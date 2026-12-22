// Runs in the browser. Reads the server's answer line by line as it arrives.
export async function hunt(target, signal, onEvent) {
  const response = await fetch("/api/check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(target),
    signal,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "Something went wrong. Try again.");
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let waiting = "";
  let finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (waiting + value).split("\n");
    waiting = lines.pop(); // the last line may still be on its way
    for (const line of lines.filter(Boolean)) {
      const event = JSON.parse(line);
      if (event.type === "error") throw new Error(event.error);
      if (event.type === "done") finished = true;
      onEvent(event);
    }
  }
  if (!finished) throw new Error("The connection dropped before the hunt finished. Try again.");
}

const KEY = "larpedo-hunts";

export function pastHunts() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// Kept in this browser only.
export function saveHunts(hunts) {
  try {
    localStorage.setItem(KEY, JSON.stringify(hunts));
  } catch {
    // storage is full or switched off, so history just won't last
  }
}
