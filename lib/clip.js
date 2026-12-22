// Runs in the browser. Takes the sound and a few pictures out of a video,
// so only those are sent and not the whole file.
const RATE = 16000; // samples a second, plenty for speech
const PIECE = 75; // seconds of sound sent at a time
const LONGEST = 300;
const PICTURES = 6;

export async function shrinkImage(source, width, height, longest = 1600) {
  const scale = Math.min(1, longest / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d").drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

async function soundOf(file) {
  // this kind of audio context changes the sound to our rate while opening it
  const context = new OfflineAudioContext(1, 1, RATE);
  const sound = await context.decodeAudioData(await file.arrayBuffer());
  const mono = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) {
    const channel = sound.getChannelData(c);
    for (let i = 0; i < mono.length; i++) mono[i] += channel[i] / sound.numberOfChannels;
  }
  return mono;
}

// Squeezes the sound into an MP3 about 8 times smaller, then into text that JSON can carry.
// Hack Club AI holds back budget by size, so big sound files get refused.
async function mp3Text(samples) {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const encoder = new Mp3Encoder(1, RATE, 32);
  const whole = Int16Array.from(samples, (s) => Math.max(-1, Math.min(1, s)) * 32767);
  let text = "";
  const add = (bytes) => bytes.forEach((byte) => (text += String.fromCharCode(byte & 255)));
  for (let i = 0; i < whole.length; i += 1152) add(encoder.encodeBuffer(whole.subarray(i, i + 1152)));
  add(encoder.flush());
  return btoa(text);
}

const once = (target, event) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The video didn't open.")), 8000);
    target.addEventListener(event, () => (clearTimeout(timer), resolve()), { once: true });
    target.addEventListener("error", () => (clearTimeout(timer), reject(new Error("The video didn't open."))), { once: true });
  });

async function picturesOf(file, seconds) {
  const video = document.createElement("video");
  video.muted = true;
  video.preload = "auto";
  const address = URL.createObjectURL(file);
  try {
    const opened = once(video, "loadeddata");
    video.src = address;
    await opened;
    // some screen recordings don't say how long they are, so use the length of the sound
    const length = Number.isFinite(video.duration) ? video.duration : seconds;
    if (!video.videoWidth || !length) return [];
    const frames = [];
    for (let i = 0; i < PICTURES; i++) {
      const moved = once(video, "seeked");
      video.currentTime = (length * (i + 0.5)) / PICTURES;
      await moved;
      frames.push(await shrinkImage(video, video.videoWidth, video.videoHeight, 720));
    }
    return frames;
  } finally {
    URL.revokeObjectURL(address);
  }
}

// Returns the pieces to send, in order. Pictures go with the first one.
export async function cutClip(file) {
  // a silent clip has no sound to open, and a sound file has no pictures
  const samples = await soundOf(file).catch(() => new Float32Array(0));
  const frames = await picturesOf(file, samples.length / RATE).catch(() => []);

  if (samples.length === 0 && frames.length === 0) {
    throw new Error("Your browser can't open that video. Try an MP4.");
  }
  if (samples.length > LONGEST * RATE) throw new Error("Keep it under 5 minutes.");

  const pieces = [];
  for (let at = 0; at < samples.length; at += PIECE * RATE) {
    pieces.push({ frames: [], sound: await mp3Text(samples.subarray(at, at + PIECE * RATE)) });
  }
  if (pieces.length === 0) pieces.push({ frames: [] });
  pieces[0].frames = frames;
  return pieces;
}
