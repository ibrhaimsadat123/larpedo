// Stops one visitor from using up the whole AI budget.
// The counts live in the server's memory, so they can start again early if Vercel
// restarts the server. That is good enough for a small project.
const LIMITS = {
  check: 5, // claims checked
  read: 20, // screenshots, links and clip pieces (a 5 minute clip is 4 pieces)
  unslop: 10, // rewrites in plain words
  larp: 10, // joke LinkedIn posts
};

let day = "";
const used = new Map();

export function overLimit(request, kind) {
  if (!process.env.VERCEL) return false; // no limit on your own computer

  // the same moment the AI budget resets: midnight UTC
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used.clear();
  }

  // Vercel fills in this header itself, so a visitor can't fake it
  const ip = (request.headers.get("x-forwarded-for") || "unknown").split(",")[0].trim();
  const key = `${kind} ${ip}`;
  const count = used.get(key) || 0;
  if (count >= LIMITS[kind]) return true;
  used.set(key, count + 1);
  return false;
}
