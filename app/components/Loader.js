// The button for screenshots and clips. Pasting and dropping work too (see useReader.js).
export default function Loader({ reader, disabled }) {
  const off = disabled || reader.busy;
  return (
    <div className="loader">
      <label className={off ? "pick off" : "pick"}>
        Add a screenshot or reel
        <input
          type="file"
          accept="image/*,video/*,audio/*"
          disabled={off}
          onChange={(event) => {
            const file = event.target.files[0];
            event.target.value = "";
            reader.readFile(file);
          }}
        />
      </label>
      <span>or paste a screenshot, drop a file, or paste a Bluesky, Hacker News or YouTube link</span>
      <p role="status" className={reader.busy ? "working" : ""}>{reader.note}</p>
      {reader.over && <div className="dropzone">Drop it in the water</div>}
    </div>
  );
}
