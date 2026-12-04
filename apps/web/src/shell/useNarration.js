// Narration mode on / off, remembered in this browser (a presenter convenience).
import {useState} from 'react';

const KEY = 'hz-demo-narration';

function read() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function useNarration() {
  const [on, setOn] = useState(read);
  const set = value => {
    setOn(value);
    try {
      localStorage.setItem(KEY, value ? '1' : '0');
    } catch {
      // Not remembered; narration still works for this visit.
    }
  };
  return [on, set];
}
