import {useState, useEffect} from 'react';

// Copied from the chem-bio-erp prototype. Navigation context (tab, filters)
// belongs to the current browser tab; business state never goes here.
export function useViewState(key, initial) {
  const storageKey = 'hz-demo-view:' + key;
  const [value, setValue] = useState(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved === null ? initial : JSON.parse(saved);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(value));
    } catch {}
  }, [storageKey, value]);
  return [value, setValue];
}
