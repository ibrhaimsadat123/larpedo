import { useEffect, useRef } from "react";
import { cleanMe, FIELDS } from "../../lib/me";

// The screen for adding details about yourself, or staying a guest.
export default function Welcome({ me, onSave, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    dialogRef.current.showModal();
  }, []);

  const known = Object.keys(me).length > 0;

  return (
    <dialog ref={dialogRef} className="welcome" aria-labelledby="welcome-title" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave(cleanMe(Object.fromEntries(new FormData(event.target))));
        }}
      >
        <h2 id="welcome-title">Who's on board?</h2>
        <p>
          Checking something you say about yourself? Tell Larpedo who "I" is. Fill in what you like, or skip it.
        </p>

        <div className="fields">
          {FIELDS.map(({ key, label, hint, type = "text", auto = "off" }) => (
            <label key={key} className={key}>
              {label}
              <input
                name={key}
                type={type}
                min={type === "number" ? 5 : undefined}
                max={type === "number" ? 120 : undefined}
                maxLength={150}
                autoComplete={auto}
                placeholder={hint}
                defaultValue={me[key] || ""}
              />
            </label>
          ))}
        </div>

        <p className="small">
          Saved in this browser only, no account. When you check a claim about yourself, these go to the AI,
          and your name, school, work or projects may be used in web searches. They never count as proof.
        </p>

        <div className="actions">
          <button className="save">Save and dive in</button>
          <button type="button" className="ghost" onClick={() => (known ? onSave({}) : onClose())}>
            {known ? "Delete my details" : "Continue as guest"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
