// digits only, so "1,200" and "1200" count as the same number
const numbers = (text) => new Set((text.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/,|\.+$/g, "")));

// The AI is told to keep every fact. This checks the part code can check: the numbers.
export function compareNumbers(before, after) {
  const old = numbers(before);
  const fresh = numbers(after);
  return {
    dropped: [...old].filter((n) => !fresh.has(n)),
    added: [...fresh].filter((n) => !old.has(n)),
  };
}
