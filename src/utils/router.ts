import { useEffect, useState } from 'react';

export interface ParsedRoute {
  path: string;
  query: URLSearchParams;
  segments: string[];
}

export function parseHash(hash: string): ParsedRoute {
  const raw = hash.replace(/^#/, '') || '/';
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  const [pathPart, queryPart = ''] = normalized.split('?');
  const cleanPath = pathPart.length > 1 ? pathPart.replace(/\/+$/, '') : '/';
  const segments = cleanPath.split('/').filter(Boolean);
  return {
    path: cleanPath,
    query: new URLSearchParams(queryPart),
    segments,
  };
}

export function navigate(to: string): void {
  const target = to.startsWith('#') ? to : `#${to.startsWith('/') ? to : `/${to}`}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function useHashRoute(): ParsedRoute {
  const [route, setRoute] = useState<ParsedRoute>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return route;
}
