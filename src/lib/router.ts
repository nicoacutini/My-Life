import { useEffect, useState } from 'react';

export type Route =
  | { page: 'today' }
  | { page: 'areas' }
  | { page: 'area'; id: string }
  | { page: 'wheel' }
  | { page: 'review' }
  | { page: 'settings' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  switch (parts[0]) {
    case 'areas':
      return parts[1] ? { page: 'area', id: parts[1] } : { page: 'areas' };
    case 'wheel':
      return { page: 'wheel' };
    case 'review':
      return { page: 'review' };
    case 'settings':
      return { page: 'settings' };
    default:
      return { page: 'today' };
  }
}

export function toHash(r: Route): string {
  if (r.page === 'area') return `#/areas/${r.id}`;
  return `#/${r.page}`;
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
