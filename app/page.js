"use client";

import { useEffect, useRef, useState } from "react";
import Larped from "./components/Larped";
import Loader from "./components/Loader";
import Ocean from "./components/Ocean";
import Puffer from "./components/Puffer";
import Results, { headline } from "./components/Results";
import { Bottle, Torpedo, Whale } from "./components/SeaButtons";
import Unslopped from "./components/Unslopped";
import Welcome from "./components/Welcome";
import Wordmark from "./components/Wordmark";
import { emit } from "./components/ocean-events";
import { MAX_LENGTH, useReader } from "./components/useReader";
import { hunt, pastHunts, saveHunts } from "../lib/hunt";
import { loadMe, saveMe } from "../lib/me";
import { takeShared } from "../lib/shared";
import { EXAMPLES } from "./examples";
import SAVED from "./examples.json";

const isLink = (text) => /^https?:\/\/\S+$/.test(text.trim());

export default function Home() {
  const [text, setText] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [still, setStill] = useState(false);
  const [past, setPast] = useState([]);
  const [me, setMe] = useState({});
  const [welcome, setWelcome] = useState(false);
  const [mine, setMine] = useState(true); // does "I" in the text mean the visitor?
  const [slop, setSlop] = useState(null);
  const [slopping, setSlopping] = useState(false);
  const [larp, setLarp] = useState("");
  const [larping, setLarping] = useState(false);
  const stopRef = useRef(null);
  const inputRef = useRef(null);
  const headingRef = useRef(null);
  const stageRef = useRef(null);

  const reader = useReader(load, loading);
  const known = Object.keys(me).length > 0;
  const ready = text.trim().length >= 10 && !reader.busy;

  // start with calm water if the device asks for less motion
  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setPast(pastHunts());
    const saved = loadMe();
    if (saved) setMe(saved);
    else setWelcome(true);
  }, []);

  // installed on a phone, Larpedo can receive screenshots and links from other apps
  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js").catch(() => {});
    if (!new URLSearchParams(window.location.search).has("shared")) return;
    window.history.replaceState(null, "", window.location.pathname);
    takeShared().then(({ file, text }) => {
      setWelcome(false);
      if (file) return reader.readFile(file);
      // apps often send a title and a link together
      const link = text.match(/https?:\/\/\S+/)?.[0];
      if (link && !link.includes("github.com")) return reader.readLink(link);
      if (text) load(text.slice(0, MAX_LENGTH));
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // somebody opened a report link
  useEffect(() => {
    const sealed = window.location.hash.match(/^#report=(.+)$/)?.[1];
    if (!sealed) return;
    fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sealed }),
    })
      .then(async (response) => {
        const report = await response.json();
        if (!response.ok) throw new Error(report.error);
        setWelcome(false);
        setResult({ ...report, sealed, id: sealed, done: true, shared: true });
      })
      .catch((problem) => setError(problem.message));
  }, []);

  // once an answer lands, let the hit play, then dive down to it
  useEffect(() => {
    if (!result?.done) return;
    const timer = setTimeout(() => {
      headingRef.current.focus({ preventScroll: true });
      headingRef.current
        .closest("section")
        .scrollIntoView({ behavior: still ? "auto" : "smooth" });
    }, still ? 0 : 900);
    return () => clearTimeout(timer);
  }, [result?.done, result?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function fire(event) {
    event.preventDefault();
    if (!ready || loading) return;
    if (isLink(text) && !text.includes("github.com")) return reader.readLink(text.trim());

    const stop = new AbortController();
    stopRef.current = stop;
    setLoading(true);
    setError("");
    setResult(null);
    reader.setNote("");
    stageRef.current.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    emit("launch");

    // build the result up as each piece arrives
    let latest = { id: Date.now(), text, claims: [], redFlags: [], score: null, done: false };
    try {
      await hunt({ text, me: known && mine ? me : undefined }, stop.signal, (update) => {
        if (update.type === "claims") {
          latest = {
            ...latest,
            redFlags: update.redFlags,
            claims: update.claims.map((claim) => ({ claim, verdict: "hunting" })),
          };
        } else if (update.type === "result") {
          latest = {
            ...latest,
            claims: latest.claims.map((c, i) => (i === update.index ? update.result : c)),
          };
          emit("ping");
        } else if (update.type === "done") {
          latest = { ...latest, score: update.score, sealed: update.sealed, done: true };
        }
        setResult(latest);
      });
      emit("hit");
      const hunts = [latest, ...past.filter((h) => h.text !== text)].slice(0, 6);
      setPast(hunts);
      saveHunts(hunts);
    } catch (problem) {
      setResult(null);
      if (!stop.signal.aborted) setError(problem.message || "Something went wrong.");
      emit("miss");
    } finally {
      setLoading(false);
    }
  }

  async function unslop() {
    setSlopping(true);
    setError("");
    setSlop(null);
    try {
      const response = await fetch("/api/unslop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "I couldn't unslop that. Try again.");
      setSlop({ ...data, text });
      emit("hit");
    } catch (problem) {
      setError(problem.message);
      emit("miss");
    } finally {
      setSlopping(false);
    }
  }

  async function larpIt() {
    setLarping(true);
    setError("");
    setLarp("");
    try {
      const response = await fetch("/api/larp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "I couldn't larp that. Try again.");
      setLarp(data.post);
      emit("hit");
    } catch (problem) {
      setError(problem.message);
      emit("miss");
    } finally {
      setLarping(false);
    }
  }

  function type(value) {
    if (value.length > text.length && value.length % 6 === 0) emit("ping");
    setText(value);
  }

  function load(example) {
    setText(example);
    setMine(false); // loaded words are usually somebody else's
    setError("");
    emit("ping");
    inputRef.current.focus();
  }

  // a practice target with a saved answer shows it at once, with no AI budget used
  function tryExample(claim) {
    load(claim);
    const saved = SAVED.results[claim];
    if (!saved) return;
    reader.setNote("");
    setResult({ ...saved, id: claim, text: claim, done: true, savedOn: SAVED.checkedOn });
    emit("hit");
  }

  function keepMe(details) {
    setMe(details);
    saveMe(details);
    setMine(true);
    setWelcome(false);
  }

  function reset() {
    setText("");
    setMine(true);
    setResult(null);
    setSlop(null);
    setLarp("");
    setError("");
    reader.setNote("");
    window.history.replaceState(null, "", window.location.pathname); // leave the report link
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    inputRef.current.focus({ preventScroll: true });
  }

  // the fish swells as you type, then shows the score
  let puff = Math.min(text.length / 160, 0.65);
  if (result?.done) puff = result.score === null ? 0.4 : result.score / 100;

  return (
    <>
      <Ocean still={still} />
      <button type="button" className="calm" aria-pressed={still} onClick={() => setStill(!still)}>
        Calm water
      </button>
      <button type="button" className="calm who" disabled={loading} onClick={() => setWelcome(true)}>
        {me.name || (known ? "Your details" : "Guest")}
      </button>
      {welcome && (
        <Welcome
          me={me}
          onSave={keepMe}
          onClose={() => {
            saveMe(me); // remember the choice, so the screen doesn't come back
            setWelcome(false);
          }}
        />
      )}

      <main className={still ? "still" : ""}>
        <div className="hero">
          <header>
            <Wordmark />
            <p className="tagline">Paste a bold claim.<br />We hunt down the evidence.</p>
          </header>

          <div ref={stageRef} className={loading ? "stage hunting" : "stage"}>
            <div className="sonar" aria-hidden="true" />
            <Puffer id="target" puff={puff} unsure={result?.done && result.score === null} />
            <p className="status" role="status">
              {loading && <Hunting result={result} />}
              {result?.done && headline(result.score)}
            </p>
          </div>

          <form onSubmit={fire}>
            <label htmlFor="claim">Your target</label>
            <textarea
              id="claim"
              ref={inputRef}
              rows={4}
              maxLength={MAX_LENGTH}
              value={text}
              onChange={(event) => type(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) fire(event);
              }}
              onPaste={(event) => {
                // a link on its own gets opened straight away
                const pasted = event.clipboardData.getData("text");
                if (text.trim() || !isLink(pasted) || pasted.includes("github.com")) return;
                event.preventDefault();
                setText(pasted.trim());
                reader.readLink(pasted.trim());
              }}
              placeholder="Paste a post, a brag, a statistic or a link"
              aria-describedby="hint"
            />
            <p id="hint" className="hint">
              <span>
                {ready ? "Locked on." : "At least 10 characters to lock on."}
                {ready && <span className="keys"> Ctrl or ⌘ + Enter fires too.</span>}
              </span>
              <span>{text.length}/{MAX_LENGTH}</span>
            </p>

            {known && (
              <label className="mine">
                <input
                  type="checkbox"
                  checked={mine}
                  disabled={loading}
                  onChange={(event) => setMine(event.target.checked)}
                />
                "I" in this text means me{me.name && ` (${me.name})`}
              </label>
            )}

            <Torpedo armed={ready} disabled={loading || !ready}>
              {loading ? "Hunting..." : "Fire"}
            </Torpedo>
            {loading && (
              <button type="button" className="stop" onClick={() => stopRef.current.abort()}>
                Stop
              </button>
            )}

            <Bottle disabled={loading || slopping || !ready || isLink(text)} onClick={unslop}>
              {slopping ? "Unslopping..." : "Unslop: say it plainly"}
            </Bottle>

            <Whale
              disabled={loading || larping || reader.busy || text.trim().length < 3 || text.trim().length > 500 || isLink(text)}
              onClick={larpIt}
            >
              {larping ? "Puffing up..." : "LinkedIn Language"}
            </Whale>

            {error && (
              <p className="error" role="alert">
                <strong>Missed.</strong> {error}
              </p>
            )}

            {slop && <Unslopped key={slop.plain} slop={slop} onClose={() => setSlop(null)} />}

            {larp && <Larped key={larp} post={larp} onClose={() => setLarp("")} />}

            <Loader reader={reader} disabled={loading} />

            <div className="examples">
              <span>Practice targets:</span>
              {EXAMPLES.map(([name, claim]) => (
                <button type="button" key={name} disabled={loading || reader.busy} onClick={() => tryExample(claim)}>
                  {name}
                </button>
              ))}
            </div>

            {past.length > 0 && (
              <div className="examples past">
                <span>Past hunts:</span>
                {past.map((old) => (
                  <button
                    type="button"
                    key={old.id}
                    disabled={loading || reader.busy}
                    onClick={() => {
                      setText(old.text);
                      setError("");
                      reader.setNote("");
                      setResult(old);
                    }}
                  >
                    {old.score === null ? "?" : `${old.score}%`} · {old.text.slice(0, 32)}
                    {old.text.length > 32 && "…"}
                  </button>
                ))}
                <button type="button" onClick={() => (setPast([]), saveHunts([]))}>
                  Clear
                </button>
              </div>
            )}
          </form>
        </div>

        {result && <Results result={result} headingRef={headingRef} onReset={reset} />}
      </main>
    </>
  );
}

// Shows how long the search has really been running.
function Hunting({ result }) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds((s) => s + 1);
      emit("ping");
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const total = result?.claims.length || 0;
  const finished = total - (result?.claims.filter((c) => c.verdict === "hunting").length || 0);

  return (
    <>
      {total === 0
        ? "Splitting it into claims"
        : `Searching and checking quotes: ${finished} of ${total} claims done`}
      <span aria-hidden="true"> · {seconds}s</span>
    </>
  );
}
