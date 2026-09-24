import { CalendarDays, Check, ExternalLink, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { formatShort } from '../lib/dates';
import { fetchEmail, getAccessToken, googleProvider, revokeToken, syncRange } from '../lib/google';
import { useStore } from '../store';

/** Tarjeta de conexión con Google Calendar (solo lectura, sin backend). */
export function GoogleConnect() {
  const { state, dispatch } = useStore();
  const g = state.settings.google;
  const [clientId, setClientId] = useState(g.clientId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(!g.clientId);

  const sync = async (id: string) => {
    const [from, to] = syncRange();
    const events = await googleProvider(id).listEvents(from, to);
    dispatch({ type: 'EVENTS_REPLACE_SOURCE', source: 'google', events });
    dispatch({ type: 'SETTINGS', patch: { google: { ...state.settings.google, clientId: id, connected: true, lastSync: new Date().toISOString() } } });
    return events.length;
  };

  const connect = async () => {
    const id = clientId.trim();
    if (!id) return setError('Pegá el Client ID de Google para conectar.');
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken(id, true);
      const email = await fetchEmail(token);
      dispatch({ type: 'SETTINGS', patch: { google: { clientId: id, connected: true, email } } });
      await sync(id);
      if (!state.settings.modules.calendar) dispatch({ type: 'MODULES', patch: { calendar: true } });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const resync = async () => {
    setBusy(true);
    setError(null);
    try {
      await sync(g.clientId);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    await revokeToken();
    dispatch({ type: 'EVENTS_REPLACE_SOURCE', source: 'google', events: [] });
    dispatch({ type: 'SETTINGS', patch: { google: { clientId: g.clientId, connected: false } } });
  };

  const googleCount = state.events.filter((e) => e.source === 'google').length;

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${g.connected ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-muted'}`}><CalendarDays size={18} strokeWidth={1.8} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Google Calendar</p>
          {g.connected ? (
            <p className="text-xs text-muted">
              <Check size={11} className="mr-0.5 inline text-accent" /> Conectado{g.email ? ` como ${g.email}` : ''}
              {g.lastSync && ` · ${googleCount} eventos · sync ${formatShort(g.lastSync.slice(0, 10))}`}
            </p>
          ) : (
            <p className="text-xs text-muted">Trae tus reuniones a la agenda. Solo lectura.</p>
          )}
        </div>
      </div>

      {g.connected ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={resync} disabled={busy}><RefreshCw size={14} className={busy ? 'animate-spin' : ''} /> Sincronizar</button>
          <button className="btn-danger" onClick={disconnect} disabled={busy}>Desconectar</button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <input className="input text-sm" value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="Client ID de Google (termina en .apps.googleusercontent.com)" spellCheck={false} />
          <button className="btn-primary w-full" onClick={connect} disabled={busy}>{busy ? 'Conectando…' : 'Conectar con Google'}</button>
          <button className="w-full text-center text-xs text-muted underline-offset-2 hover:underline" onClick={() => setShowHelp(!showHelp)}>
            {showHelp ? 'Ocultar instrucciones' : '¿De dónde saco el Client ID?'}
          </button>
          {showHelp && (
            <ol className="list-decimal space-y-1 rounded-xl bg-surface-2/60 p-3 pl-7 text-xs text-ink/80">
              <li>Entrá a <a className="inline-flex items-center gap-0.5 text-accent" href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">Google Cloud Console <ExternalLink size={10} /></a> y creá un proyecto.</li>
              <li>Activá la <strong>Google Calendar API</strong> en "APIs y servicios".</li>
              <li>Configurá la pantalla de consentimiento (tipo Externo, agregá tu mail como usuario de prueba).</li>
              <li>Creá una credencial <strong>ID de cliente OAuth</strong>, tipo "Aplicación web", y en "Orígenes de JavaScript autorizados" poné la dirección donde usás esta app (por ejemplo <code>https://tu-app.vercel.app</code>).</li>
              <li>Copiá el Client ID y pegalo arriba. No hace falta el secreto.</li>
            </ol>
          )}
        </div>
      )}
      {error && <p className="mt-2 rounded-xl bg-danger-soft px-3 py-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
