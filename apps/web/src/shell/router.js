// Hash routes: #/<page>[/<id>][?key=value]. Pages open by key; no page codes in URLs.
import {useEffect, useState} from 'react';

export function parseHash(hash) {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const [page = '', id = ''] = path.split('/');
  return {page, id: id ? decodeURIComponent(id) : null, query: Object.fromEntries(new URLSearchParams(query))};
}

export function navigate(page, id, query) {
  const search = query ? '?' + new URLSearchParams(query).toString() : '';
  location.hash = `/${page}${id ? '/' + encodeURIComponent(id) : ''}${search}`;
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
