// Shared by the seed builders.
// Runs `fn` with the demo clock set to `time`, then restores it.
export function at(state, time, fn) {
  const saved = state.now;
  state.now = time;
  try {
    return fn();
  } finally {
    state.now = saved;
  }
}
