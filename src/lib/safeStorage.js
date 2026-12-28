/**
 * Wrapper sicuro per localStorage (evita crash su browser in-app o Safari/Brave restrittivi).
 */
const memoryFallback = new Map();

export function storageGet(key, fallback = null) {
  try {
    const val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch {
    return memoryFallback.has(key) ? memoryFallback.get(key) : fallback;
  }
}

export function storageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memoryFallback.set(key, value);
  }
}

export function storageRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    memoryFallback.delete(key);
  }
}
