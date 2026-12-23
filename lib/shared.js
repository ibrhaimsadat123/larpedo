// Takes what was shared to the app (see public/sw.js), then forgets it.
export async function takeShared() {
  const cache = await caches.open("larpedo-share");
  const file = await cache.match("/shared-file");
  const words = await cache.match("/shared-text");
  await Promise.all([cache.delete("/shared-file"), cache.delete("/shared-text")]);

  const blob = file && (await file.blob());
  return {
    file: blob ? new File([blob], "shared", { type: blob.type }) : null,
    text: words ? (await words.text()).trim() : "",
  };
}
