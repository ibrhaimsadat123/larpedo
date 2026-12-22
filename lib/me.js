// The details someone can add about themselves. All optional.
export const FIELDS = [
  { key: "name", label: "Name", hint: "The name people would find you by", auto: "name" },
  { key: "age", label: "Age", hint: "18", type: "number" },
  { key: "nationality", label: "Nationality", hint: "Pakistani" },
  { key: "residence", label: "Where you live", hint: "City and country, no street address" },
  { key: "work", label: "School or work", hint: "Student at..., founder of..." },
  { key: "projects", label: "Your projects or company", hint: "Names of things you've made" },
  { key: "links", label: "Public links or handles", hint: "github.com/you, your site" },
];

const MAX = 150;

// Keeps only the fields above, as short text. Used in the browser and on the server.
export function cleanMe(details) {
  const me = {};
  for (const { key } of FIELDS) {
    const value = String(details?.[key] ?? "").replace(/\s+/g, " ").trim().slice(0, MAX);
    if (value) me[key] = value;
  }
  return me;
}

export const describeMe = (me) =>
  FIELDS.filter(({ key }) => me[key]).map(({ key, label }) => `${label}: ${me[key]}`).join("\n");

const KEY = "larpedo-me";

// null means this visitor has not seen the welcome screen yet
export function loadMe() {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === null ? null : cleanMe(JSON.parse(saved));
  } catch {
    return null;
  }
}

export function saveMe(me) {
  try {
    localStorage.setItem(KEY, JSON.stringify(me));
  } catch {
    // storage is switched off, so the details last until the page closes
  }
}
