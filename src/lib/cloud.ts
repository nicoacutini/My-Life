import { AuthClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';
import type { AppState, Proposal } from '../types';
import { migrate } from './storage';

// Cuentas y guardado en la nube (Supabase). Si no hay credenciales configuradas,
// la app sigue funcionando como antes: todo en el dispositivo, sin login.
// Se usan solo las piezas de login y base de datos de Supabase, no el cliente completo: carga más liviana.
const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function makeClient(base: string, key: string) {
  const auth = new AuthClient({
    url: `${base}/auth/v1`,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    storageKey: 'my-life:auth',
    // Flujo implícito: los links de confirmación y de nueva contraseña funcionan
    // aunque se abran en otro navegador o en otro dispositivo.
    flowType: 'implicit',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  });
  // Cada pedido a la base va con la sesión de quien está adentro: así la base solo le devuelve lo suyo.
  const fetchWithAuth: typeof fetch = async (input, init) => {
    const { data } = await auth.getSession();
    const headers = new Headers(init?.headers);
    headers.set('apikey', key);
    headers.set('Authorization', `Bearer ${data.session?.access_token ?? key}`);
    return fetch(input, { ...init, headers });
  };
  const db = new PostgrestClient(`${base}/rest/v1`, { headers: { apikey: key }, fetch: fetchWithAuth });
  return { auth, from: db.from.bind(db), rpc: db.rpc.bind(db) };
}

export const supabase = url && anonKey ? makeClient(url, anonKey) : null;

export const cloudEnabled = supabase !== null;

export interface Remote {
  data: AppState;
  updatedAt: string;
}

export async function fetchRemote(userId: string): Promise<Remote | null> {
  const { data, error } = await supabase!.from('user_state').select('data, updated_at').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const state = migrate(data.data);
  return state ? { data: state, updatedAt: data.updated_at as string } : null;
}

/** Guarda el estado completo. Devuelve la hora del servidor, que sirve para detectar cambios desde otro dispositivo. */
export async function pushRemote(userId: string, state: AppState): Promise<string> {
  const { data, error } = await supabase!
    .from('user_state')
    .upsert({ user_id: userId, data: state })
    .select('updated_at')
    .single();
  if (error) throw error;
  return data.updated_at as string;
}

/** El email y el usuario los completa la base desde la sesión. */
export async function sendProposalToCloud(p: Proposal, interests: string[]): Promise<void> {
  const { error } = await supabase!.from('proposals').insert({ kind: p.kind, text: p.text, interests });
  if (error) throw error;
}

export async function deleteMyAccount(): Promise<void> {
  const { error } = await supabase!.rpc('delete_my_account');
  if (error) throw error;
}

// Marca de sincronización por usuario: si hay cambios locales sin subir y cuándo fue la última versión de la nube.
export interface SyncMeta {
  dirty: boolean;
  savedAt: string;
  remoteAt: string | null;
}
const metaKey = (uid: string) => `my-life:sync:${uid}`;

export function readMeta(uid: string): SyncMeta {
  try {
    const raw = localStorage.getItem(metaKey(uid));
    if (raw) return { dirty: false, savedAt: '', remoteAt: null, ...JSON.parse(raw) };
  } catch {
    /* noop */
  }
  return { dirty: false, savedAt: '', remoteAt: null };
}

export function writeMeta(uid: string, patch: Partial<SyncMeta>): void {
  try {
    localStorage.setItem(metaKey(uid), JSON.stringify({ ...readMeta(uid), ...patch }));
  } catch {
    /* noop */
  }
}

export function clearMeta(uid: string): void {
  try {
    localStorage.removeItem(metaKey(uid));
  } catch {
    /* noop */
  }
}

/** Mensajes de error de Supabase, en criollo. */
export function authErrorText(e: unknown): string {
  const err = e as { message?: string; status?: number; code?: string };
  const m = (err?.message ?? '').toLowerCase();
  if (err?.status === 429 || m.includes('rate limit')) return 'Demasiados intentos seguidos. Probá de nuevo en unos minutos.';
  if (m.includes('invalid login credentials')) return 'El email o la contraseña no coinciden.';
  if (m.includes('already registered') || m.includes('already been registered') || err?.code === 'user_already_exists') return 'Ya hay una cuenta con ese email. Entrá con tu contraseña.';
  if (m.includes('email not confirmed')) return 'Falta confirmar tu email. Buscá el mail que te mandamos y abrí el link.';
  if (m.includes('password') && (m.includes('at least') || m.includes('short'))) return 'La contraseña tiene que tener al menos 8 caracteres.';
  if (m.includes('weak') || m.includes('pwned')) return 'Esa contraseña es muy fácil de adivinar. Probá con otra.';
  if (m.includes('invalid') && m.includes('email')) return 'Revisá el email, parece que tiene un error.';
  if (m.includes('same') && m.includes('password')) return 'La nueva contraseña tiene que ser distinta de la anterior.';
  if (m.includes('fetch') || m.includes('network') || m.includes('failed to')) return 'Sin conexión. Revisá internet y probá de nuevo.';
  return 'Algo no salió bien. Probá de nuevo en un momento.';
}
