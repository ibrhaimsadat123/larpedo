import { useEffect, useRef, useState } from "react";
import { cutClip, shrinkImage } from "../../lib/clip";

export const MAX_LENGTH = 5000;

async function send(body) {
  const response = await fetch("/api/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "I couldn't read that.");
  return data.text || "";
}

async function readFile(file, say) {
  if (file.type.startsWith("image/")) {
    say("Reading the screenshot...");
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error("Your browser can't open that picture. Try a PNG or JPG.");
    });
    return send({ image: await shrinkImage(bitmap, bitmap.width, bitmap.height) });
  }
  if (/^(video|audio)\//.test(file.type)) {
    say("Opening the clip...");
    const pieces = await cutClip(file);
    say("Listening to the clip and reading its text...");
    const texts = await Promise.all(pieces.map((clip) => send({ clip })));
    const text = texts.filter(Boolean).join("\n");
    if (!text) throw new Error("I didn't hear or see any words in that clip.");
    return text;
  }
  throw new Error("Add a picture, a video or a sound file.");
}

// Turns links, screenshots and clips into text for the target box.
export function useReader(onText, blocked) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);

  async function run(job) {
    if (busy || blocked) return;
    setBusy(true);
    try {
      const text = await job(setNote);
      onText(text.slice(0, MAX_LENGTH));
      setNote(
        text.length > MAX_LENGTH
          ? `Loaded the first ${MAX_LENGTH} characters. Check the words, then fire.`
          : "Loaded. Check the words, then fire."
      );
    } catch (problem) {
      setNote(problem.message);
    } finally {
      setBusy(false);
    }
  }

  const readClipFile = (file) => file && run((say) => readFile(file, say));
  const readLink = (link) =>
    run((say) => {
      say("Reading the link...");
      return send({ link });
    });

  // the listeners below are added once, so they reach the newest version through this
  const latest = useRef(readClipFile);
  useEffect(() => {
    latest.current = readClipFile;
  });

  // paste or drop a file anywhere on the page
  useEffect(() => {
    const hasFile = (event) => event.dataTransfer?.types.includes("Files");
    const paste = (event) => {
      const file = event.clipboardData?.files[0];
      if (!file) return;
      event.preventDefault();
      latest.current(file);
    };
    const drag = (event) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      setOver(true);
    };
    const leave = (event) => !event.relatedTarget && setOver(false);
    const drop = (event) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      setOver(false);
      latest.current(event.dataTransfer.files[0]);
    };
    const events = { paste, dragover: drag, dragleave: leave, drop };
    Object.entries(events).forEach(([name, run]) => window.addEventListener(name, run));
    return () => Object.entries(events).forEach(([name, run]) => window.removeEventListener(name, run));
  }, []);

  return { note, setNote, busy, over, readLink, readFile: readClipFile };
}
