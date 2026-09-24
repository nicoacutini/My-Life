// Google Calendar, solo lectura, sin backend: usa Google Identity Services
// (flujo de token en el navegador) con un Client ID propio. El token dura ~1 h
// y se vuelve a pedir al sincronizar; no se guarda ningún secreto.
import type { CalendarEvent } from '../types';
import type { CalendarProvider } from './calendar';
import { addDays, todayISO } from './dates';

const SCOPE = 'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/userinfo.email';
const GIS_SRC = 'https://accounts.google.com/gsi/client';
const TOKEN_KEY = 'life-os:google-token';

type TokenClient = { requestAccessToken: (o?: { prompt?: string }) => void };
type GoogleGlobal = { accounts: { oauth2: { initTokenClient: (c: { client_id: string; scope: string; callback: (r: { access_token?: string; expires_in?: number; error?: string }) => void }) => TokenClient; revoke: (t: string, cb?: () => void) => void } } };

function loadGIS(): Promise<GoogleGlobal> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as { google?: GoogleGlobal };
    if (w.google?.accounts) return resolve(w.google);
    const s = document.createElement('script');
    s.src = GIS_SRC;
    s.async = true;
    s.onload = () => (w.google ? resolve(w.google) : reject(new Error('No se pudo cargar Google Identity.')));
    s.onerror = () => reject(new Error('No se pudo cargar Google Identity. ¿Hay conexión?'));
    document.head.appendChild(s);
  });
}

function cachedToken(): string | null {
  try {
    const raw = sessionStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, exp } = JSON.parse(raw) as { token: string; exp: number };
    return Date.now() < exp - 60000 ? token : null;
  } catch {
    return null;
  }
}

export async function getAccessToken(clientId: string, interactive: boolean): Promise<string> {
  const cached = cachedToken();
  if (cached) return cached;
  const google = await loadGIS();
  return new Promise((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: SCOPE,
      callback: (r) => {
        if (r.error || !r.access_token) return reject(new Error(r.error === 'access_denied' ? 'Permiso denegado.' : `Google devolvió un error: ${r.error ?? 'sin token'}`));
        try {
          sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ token: r.access_token, exp: Date.now() + (r.expires_in ?? 3600) * 1000 }));
        } catch {
          /* noop */
        }
        resolve(r.access_token);
      },
    });
    client.requestAccessToken({ prompt: interactive ? 'consent' : '' });
  });
}

export async function fetchEmail(token: string): Promise<string | undefined> {
  const r = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return undefined;
  const j = (await r.json()) as { email?: string };
  return j.email;
}

interface GEvent {
  id: string;
  summary?: string;
  location?: string;
  description?: string;
  hangoutLink?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
  status?: string;
}

function localISO(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function hhmm(d: Date) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function toCalendarEvent(g: GEvent): CalendarEvent | null {
  if (g.status === 'cancelled') return null;
  const allDay = !!g.start.date;
  const start = allDay ? null : new Date(g.start.dateTime!);
  const end = allDay ? null : new Date(g.end.dateTime!);
  return {
    id: `google:${g.id}`,
    title: g.summary || '(Sin título)',
    date: allDay ? g.start.date! : localISO(start!),
    allDay,
    start: start ? hhmm(start) : undefined,
    end: end ? hhmm(end) : undefined,
    location: g.location || g.hangoutLink || undefined,
    notes: g.description || undefined,
    repeat: 'none', // Google ya expande las repeticiones (singleEvents=true)
    source: 'google',
    externalId: g.id,
    createdAt: new Date().toISOString(),
  };
}

export function googleProvider(clientId: string): CalendarProvider {
  return {
    id: 'google',
    name: 'Google Calendar',
    async listEvents(fromISO, toISO) {
      const token = await getAccessToken(clientId, false);
      const params = new URLSearchParams({
        timeMin: new Date(`${fromISO}T00:00:00`).toISOString(),
        timeMax: new Date(`${toISO}T23:59:59`).toISOString(),
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '250',
      });
      const r = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      if (r.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        throw new Error('La sesión de Google venció. Tocá "Sincronizar" de nuevo.');
      }
      if (!r.ok) throw new Error(`Google Calendar respondió ${r.status}.`);
      const j = (await r.json()) as { items?: GEvent[] };
      return (j.items ?? []).map(toCalendarEvent).filter((e): e is CalendarEvent => e !== null);
    },
  };
}

/** Rango que sincronizamos: 2 semanas atrás, 8 adelante. */
export function syncRange(): [string, string] {
  const t = todayISO();
  return [addDays(t, -14), addDays(t, 56)];
}

export async function revokeToken() {
  const t = cachedToken();
  sessionStorage.removeItem(TOKEN_KEY);
  if (!t) return;
  try {
    const google = await loadGIS();
    google.accounts.oauth2.revoke(t);
  } catch {
    /* noop */
  }
}
