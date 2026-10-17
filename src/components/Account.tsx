import { Eye, EyeOff } from 'lucide-react';
import type { Session } from '@supabase/auth-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type FormEvent, type MutableRefObject, type ReactNode } from 'react';
import { TORSO } from '../lib/art';
import { authErrorText, clearMeta, cloudEnabled, deleteMyAccount, fetchRemote, pushRemote, readMeta, supabase, writeMeta } from '../lib/cloud';
import { clearDeviceState, clearState, loadDeviceState, loadState, saveState, setStorageScope } from '../lib/storage';
import { StoreProvider, makeInitialState, useStore } from '../store';
import type { AppState } from '../types';
import { useConfirm } from './Confirm';

export type SyncStatus = 'saved' | 'saving' | 'offline';

export interface Account {
  email: string;
  userId: string;
  status: SyncStatus;
  signOut: () => Promise<void>;
  changePassword: (password: string) => Promise<string | null>;
  deleteAccount: () => Promise<void>;
}

const AccountCtx = createContext<Account | null>(null);
/** La cuenta con sesión iniciada, o null si la app corre sin cuentas (todo en el dispositivo). */
export const useAccount = () => useContext(AccountCtx);

type Phase =
  | { kind: 'loading' }
  | { kind: 'signedOut' }
  | { kind: 'migrate'; device: AppState }
  | { kind: 'error' }
  | { kind: 'ready'; initial: AppState };

/** Sin credenciales de Supabase la app funciona como siempre. Con credenciales, pide cuenta. */
export function AccountGate({ children }: { children: ReactNode }) {
  if (!cloudEnabled) return <StoreProvider>{children}</StoreProvider>;
  return <CloudGate>{children}</CloudGate>;
}

function CloudGate({ children }: { children: ReactNode }) {
  const { ask } = useConfirm();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [status, setStatus] = useState<SyncStatus>('saved');
  const [attempt, setAttempt] = useState(0);
  const flushRef = useRef<() => Promise<boolean>>(async () => true);
  const known = session !== undefined;
  const uid = session?.user.id ?? null;
  const email = session?.user.email ?? '';

  useSystemTheme(phase.kind !== 'ready');

  useEffect(() => {
    const { data } = supabase!.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Al entrar: se trae el progreso de la cuenta. Una cuenta nueva empieza de cero.
  useEffect(() => {
    if (!known) return;
    if (!uid) {
      setStorageScope(null);
      setPhase({ kind: 'signedOut' });
      return;
    }
    let cancelled = false;
    setPhase({ kind: 'loading' });
    (async () => {
      setStorageScope(uid);
      const local = loadState();
      const meta = readMeta(uid);
      let remote: Awaited<ReturnType<typeof fetchRemote>> = null;
      try {
        remote = await fetchRemote(uid);
      } catch {
        if (cancelled) return;
        if (local) {
          setStatus(meta.dirty ? 'offline' : 'saved');
          setPhase({ kind: 'ready', initial: local });
        } else setPhase({ kind: 'error' });
        return;
      }
      if (cancelled) return;
      const localIsNewer = !!local && meta.dirty && Date.parse(meta.savedAt) > Date.parse(remote?.updatedAt ?? '');
      if (remote && !localIsNewer) {
        saveState(remote.data);
        writeMeta(uid, { dirty: false, remoteAt: remote.updatedAt });
        setPhase({ kind: 'ready', initial: remote.data });
        return;
      }
      if (local) {
        writeMeta(uid, { dirty: true });
        setPhase({ kind: 'ready', initial: local });
        return;
      }
      const device = loadDeviceState();
      if (device?.settings.onboarded) {
        setPhase({ kind: 'migrate', device });
        return;
      }
      setPhase({ kind: 'ready', initial: makeInitialState() });
    })();
    return () => {
      cancelled = true;
    };
  }, [known, uid, attempt]);

  const leave = useCallback(async () => {
    if (!uid) return;
    await supabase!.auth.signOut({ scope: 'local' }).catch(() => undefined);
    // En un dispositivo compartido no queda nada del usuario que salió.
    clearState();
    clearMeta(uid);
    clearSessionLeftovers();
    setStorageScope(null);
    setStatus('saved');
    setRecovery(false);
    setSession(null);
  }, [uid]);

  const account = useMemo<Account | null>(() => {
    if (!uid) return null;
    return {
      email,
      userId: uid,
      status,
      signOut: async () => {
        const ok = await flushRef.current();
        if (!ok && readMeta(uid).dirty) {
          const go = await ask('Hay cambios que todavía no llegaron a tu cuenta porque no hay conexión. Si salís ahora, se pierden.', { ok: 'Salir igual', danger: true });
          if (!go) return;
        }
        await leave();
      },
      changePassword: async (password: string) => {
        const { error } = await supabase!.auth.updateUser({ password });
        return error ? authErrorText(error) : null;
      },
      deleteAccount: async () => {
        await deleteMyAccount();
        await leave();
      },
    };
  }, [uid, email, status, ask, leave]);

  if (phase.kind === 'loading') return <Splash />;
  if (phase.kind === 'signedOut') return <AuthScreen />;
  if (phase.kind === 'error')
    return (
      <Center>
        <p className="eyebrow">My Life</p>
        <h1 className="mt-3 text-3xl">No pudimos conectar con tu cuenta</h1>
        <p className="mt-2 text-sm text-muted">Revisá la conexión a internet y probá de nuevo.</p>
        <button className="btn-primary mt-8 w-full py-3" onClick={() => setAttempt((a) => a + 1)}>Reintentar</button>
        <button className="btn-ghost mt-2 w-full" onClick={() => void leave()}>Salir</button>
      </Center>
    );
  if (phase.kind === 'migrate')
    return (
      <MigrateScreen
        device={phase.device}
        onKeep={() => {
          if (!uid) return;
          writeMeta(uid, { dirty: true, savedAt: new Date().toISOString() });
          saveState(phase.device);
          clearDeviceState();
          setPhase({ kind: 'ready', initial: phase.device });
        }}
        onFresh={() => {
          clearDeviceState();
          setPhase({ kind: 'ready', initial: makeInitialState() });
        }}
      />
    );

  // Sin usuario (por ejemplo, justo al cerrar sesión) nunca se monta el progreso.
  if (!uid) return <Splash />;

  return (
    <AccountCtx.Provider value={account}>
      <StoreProvider key={uid} initial={phase.initial}>
        <CloudSync uid={uid} initial={phase.initial} onStatus={setStatus} flushRef={flushRef} />
        {recovery ? <NewPassword onDone={() => setRecovery(false)} /> : children}
      </StoreProvider>
    </AccountCtx.Provider>
  );
}

/** Sube los cambios a la cuenta (agrupados), y al volver a la app trae lo que se haya hecho en otro dispositivo. */
function CloudSync({ uid, initial, onStatus, flushRef }: { uid: string; initial: AppState; onStatus: (s: SyncStatus) => void; flushRef: MutableRefObject<() => Promise<boolean>> }) {
  const { state, dispatch } = useStore();
  const skip = useRef<AppState | null>(initial);
  const pending = useRef<AppState | null>(readMeta(uid).dirty ? initial : null);
  const timer = useRef<number | undefined>(undefined);
  const retry = useRef<number | undefined>(undefined);
  const inflight = useRef<Promise<boolean> | null>(null);

  const flush = useCallback(async (): Promise<boolean> => {
    window.clearTimeout(timer.current);
    if (inflight.current) await inflight.current;
    const st = pending.current;
    if (!st) return true;
    const run = (async () => {
      onStatus('saving');
      try {
        const at = await pushRemote(uid, st);
        writeMeta(uid, { remoteAt: at });
        if (pending.current === st) {
          pending.current = null;
          writeMeta(uid, { dirty: false });
          onStatus('saved');
        }
        return true;
      } catch {
        onStatus('offline');
        window.clearTimeout(retry.current);
        retry.current = window.setTimeout(() => void flushRef.current(), 20000);
        return false;
      }
    })();
    inflight.current = run;
    const ok = await run;
    inflight.current = null;
    if (ok && pending.current) return flushRef.current();
    return ok;
  }, [uid, onStatus, flushRef]);

  useEffect(() => {
    flushRef.current = flush;
  }, [flush, flushRef]);

  useEffect(() => {
    if (pending.current) void flush();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state === skip.current) return;
    skip.current = null;
    pending.current = state;
    writeMeta(uid, { dirty: true, savedAt: new Date().toISOString() });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 1200);
  }, [state, uid, flush]);

  useEffect(() => {
    const pull = async () => {
      if (pending.current || readMeta(uid).dirty) {
        void flush();
        return;
      }
      try {
        const r = await fetchRemote(uid);
        const m = readMeta(uid);
        if (r && r.updatedAt !== m.remoteAt && !m.dirty && !pending.current) {
          skip.current = r.data;
          writeMeta(uid, { remoteAt: r.updatedAt });
          dispatch({ type: 'REPLACE', state: r.data });
        }
        onStatus('saved');
      } catch {
        /* sin conexión: se vuelve a intentar al próximo regreso */
      }
    };
    const onVis = () => (document.visibilityState === 'hidden' ? void flush() : void pull());
    const onOnline = () => void flush();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('online', onOnline);
      window.clearTimeout(timer.current);
      window.clearTimeout(retry.current);
    };
  }, [uid, flush, dispatch, onStatus]);

  return null;
}

/** Restos de la sesión que no son parte del progreso: avisos ya mostrados, timer de enfoque, token de Google. */
function clearSessionLeftovers() {
  try {
    for (const k of ['my-life:hero-seen', 'my-life:reminders-fired', 'my-life:focus-timer']) localStorage.removeItem(k);
    sessionStorage.clear();
  } catch {
    /* noop */
  }
}

function useSystemTheme(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.classList.toggle('dark', mq.matches);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mq.matches ? '#141311' : '#f4f3f0');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [active]);
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <p className="eyebrow fade-in">My Life</p>
    </div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-7 py-10">{children}</div>;
}

function PasswordInput({ value, onChange, placeholder, autoComplete }: { value: string; onChange: (v: string) => void; placeholder: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input className="input px-10" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} aria-label="Contraseña" />
      <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted" onClick={() => setShow(!show)} aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

type Mode = 'login' | 'signup' | 'reset';

function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<null | 'confirm' | 'reset'>(null);

  // Si se volvió desde un link vencido o ya usado, se avisa y se limpia la dirección.
  useEffect(() => {
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (h.get('error_description') || h.get('error')) {
      setError('Ese link ya venció o ya se usó. Pedí uno nuevo.');
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const switchTo = (m: Mode) => {
    setMode(m);
    setError('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const em = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em)) return setError('Revisá el email, parece que tiene un error.');
    if (mode === 'login' && !password) return setError('Escribí tu contraseña.');
    if (mode === 'signup' && password.length < 8) return setError('La contraseña tiene que tener al menos 8 caracteres.');
    const redirectTo = window.location.origin + window.location.pathname;
    setBusy(true);
    try {
      if (mode === 'login') {
        const { error: err } = await supabase!.auth.signInWithPassword({ email: em, password });
        if (err) throw err;
      } else if (mode === 'signup') {
        const { data, error: err } = await supabase!.auth.signUp({ email: em, password, options: { emailRedirectTo: redirectTo } });
        if (err) throw err;
        if (!data.session) setSent('confirm');
      } else {
        const { error: err } = await supabase!.auth.resetPasswordForEmail(em, { redirectTo });
        if (err) throw err;
        setSent('reset');
      }
    } catch (err) {
      setError(authErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent)
    return (
      <Center>
        <p className="eyebrow">My Life</p>
        <h1 className="mt-3 text-4xl">Revisá tu mail</h1>
        <div className="mt-4 h-px w-12 bg-accent/60" />
        <p className="mt-4 text-ink/80">
          {sent === 'confirm'
            ? <>Te mandamos un link a <strong>{email.trim()}</strong> para confirmar tu cuenta. Abrilo y listo.</>
            : <>Si hay una cuenta con <strong>{email.trim()}</strong>, te llega un link para elegir una contraseña nueva.</>}
        </p>
        <p className="mt-2 text-xs text-muted">Si no aparece, mirá en spam o promociones.</p>
        <button className="btn-ghost mt-8 w-full" onClick={() => { setSent(null); switchTo('login'); }}>Volver a entrar</button>
      </Center>
    );

  const intro = mode === 'signup' ? 'Tu cuenta guarda tu progreso y lo lleva a todos tus dispositivos.' : mode === 'reset' ? 'Te mandamos un link para elegir una contraseña nueva.' : 'Entrá para seguir donde lo dejaste.';

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <div className="relative -mt-[var(--safe-top)] aspect-[16/11] w-full overflow-hidden">
        <img src={TORSO} alt="" className="fade-bottom h-full w-full object-cover object-center" fetchPriority="high" />
      </div>
      <form onSubmit={submit} className="flex flex-1 flex-col items-center px-6 pb-8" noValidate>
        <p className="eyebrow">My Life</p>
        <h1 className="mt-2 text-4xl leading-tight">Tu vida, en un solo lugar.</h1>
        <div className="mt-4 h-px w-12 bg-accent/60" />

        {mode !== 'reset' && (
          <div className="mt-6 grid w-full grid-cols-2 rounded-full bg-surface-2 p-1 text-sm" role="tablist">
            {(
              [
                ['login', 'Entrar'],
                ['signup', 'Crear cuenta'],
              ] as Array<[Mode, string]>
            ).map(([m, l]) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => switchTo(m)} className={`rounded-full py-2 font-medium transition ${mode === m ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}>
                {l}
              </button>
            ))}
          </div>
        )}

        <p className="mt-4 max-w-xs text-sm text-muted">{intro}</p>

        <div className="mt-5 w-full space-y-2.5">
          <input className="input" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" />
          {mode !== 'reset' && (
            <PasswordInput value={password} onChange={setPassword} placeholder={mode === 'signup' ? 'Contraseña, mínimo 8 caracteres' : 'Contraseña'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
          )}
        </div>

        {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}

        <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={busy}>
          {busy ? 'Un momento…' : mode === 'signup' ? 'Crear cuenta' : mode === 'reset' ? 'Mandar link' : 'Entrar'}
        </button>
        {mode === 'login' && (
          <button type="button" className="mt-3 text-sm text-muted underline-offset-4 hover:underline" onClick={() => switchTo('reset')}>
            ¿Olvidaste tu contraseña?
          </button>
        )}
        {mode === 'reset' && (
          <button type="button" className="mt-3 text-sm text-muted underline-offset-4 hover:underline" onClick={() => switchTo('login')}>
            Volver
          </button>
        )}
        <div className="flex-1" />
        <p className="mt-8 text-xs text-faint">Tu progreso es privado. Solo vos lo ves.</p>
      </form>
    </div>
  );
}

function MigrateScreen({ device, onKeep, onFresh }: { device: AppState; onKeep: () => void; onFresh: () => void }) {
  const name = device.settings.name.trim();
  return (
    <Center>
      <p className="eyebrow">My Life</p>
      <h1 className="mt-3 text-3xl leading-tight">Hay un progreso guardado en este dispositivo</h1>
      <div className="mt-4 h-px w-12 bg-accent/60" />
      <p className="mt-4 text-ink/80">
        {name ? <>Es de <strong>{name}</strong>, de antes de las cuentas.</> : 'Es de antes de las cuentas.'} ¿Lo pasamos a tu cuenta?
      </p>
      <button className="btn-primary mt-8 w-full py-3" onClick={onKeep}>Pasarlo a mi cuenta</button>
      <button className="btn-ghost mt-2 w-full" onClick={onFresh}>Empezar de cero</button>
      <p className="mt-4 text-xs text-muted">Si empezás de cero, ese progreso se borra de este dispositivo.</p>
    </Center>
  );
}

function NewPassword({ onDone }: { onDone: () => void }) {
  const account = useAccount();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError('La contraseña tiene que tener al menos 8 caracteres.');
    setBusy(true);
    const err = await account!.changePassword(password);
    setBusy(false);
    if (err) setError(err);
    else onDone();
  };
  return (
    <Center>
      <form onSubmit={save} className="w-full" noValidate>
        <p className="eyebrow">My Life</p>
        <h1 className="mt-3 text-4xl">Elegí tu nueva contraseña</h1>
        <div className="mx-auto mt-4 h-px w-12 bg-accent/60" />
        <p className="mt-4 text-sm text-muted">Para {account?.email}.</p>
        <div className="mt-5">
          <PasswordInput value={password} onChange={setPassword} placeholder="Nueva contraseña, mínimo 8" autoComplete="new-password" />
        </div>
        {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
        <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={busy}>{busy ? 'Un momento…' : 'Guardar contraseña'}</button>
        <button type="button" className="btn-ghost mt-2 w-full" onClick={onDone}>Ahora no</button>
      </form>
    </Center>
  );
}
