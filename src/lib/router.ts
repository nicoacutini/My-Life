import { useEffect, useState } from 'react';

export type Route =
  | { page: 'today' }
  | { page: 'agenda'; date?: string }
  | { page: 'areas' }
  | { page: 'area'; id: string }
  | { page: 'progress'; tab?: 'wheel' | 'review' }
  | { page: 'more' }
  | { page: 'finance' }
  | { page: 'focus'; taskId?: string }
  | { page: 'settings' }
  | { page: 'hero' }
  | { page: 'gym'; tab?: GymTab; id?: string };

export type GymTab = 'hoy' | 'historial' | 'progreso' | 'biblioteca' | 'ejercicio';

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  switch (parts[0]) {
    case 'agenda':
      return { page: 'agenda', date: parts[1] };
    case 'areas':
      return parts[1] ? { page: 'area', id: parts[1] } : { page: 'areas' };
    case 'progress':
      return { page: 'progress', tab: parts[1] === 'review' ? 'review' : 'wheel' };
    case 'wheel':
      return { page: 'progress', tab: 'wheel' };
    case 'review':
      return { page: 'progress', tab: 'review' };
    case 'more':
      return { page: 'more' };
    case 'finance':
      return { page: 'finance' };
    case 'focus':
      return { page: 'focus', taskId: parts[1] };
    case 'settings':
      return { page: 'settings' };
    case 'hero':
      return { page: 'hero' };
    case 'gym': {
      const tab = (['historial', 'progreso', 'biblioteca', 'ejercicio'] as const).find((t) => t === parts[1]);
      return { page: 'gym', tab: tab ?? 'hoy', id: parts[2] ? decodeURIComponent(parts[2]) : undefined };
    }
    default:
      return { page: 'today' };
  }
}

export function toHash(r: Route): string {
  switch (r.page) {
    case 'area':
      return `#/areas/${r.id}`;
    case 'agenda':
      return r.date ? `#/agenda/${r.date}` : '#/agenda';
    case 'progress':
      return `#/progress/${r.tab ?? 'wheel'}`;
    case 'focus':
      return r.taskId ? `#/focus/${r.taskId}` : '#/focus';
    case 'gym':
      return `#/gym${r.tab && r.tab !== 'hoy' ? `/${r.tab}` : ''}${r.id ? `/${encodeURIComponent(r.id)}` : ''}`;
    default:
      return `#/${r.page}`;
  }
}

export function navigate(r: Route) {
  window.location.hash = toHash(r);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
