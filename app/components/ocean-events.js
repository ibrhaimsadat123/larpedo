// The page tells the water what happened: "launch", "hit", "miss" or "ping".
export function emit(type, detail = {}) {
  window.dispatchEvent(new CustomEvent("ocean", { detail: { type, ...detail } }));
}
