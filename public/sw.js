// Catches what a phone shares to Larpedo and holds it for the page to pick up.
// The file stays on the phone until the page reads it.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.pathname !== "/share") return;

  event.respondWith(
    (async () => {
      const form = await event.request.formData();
      const cache = await caches.open("larpedo-share");
      const file = form.get("media");
      if (file && file.size) {
        await cache.put("/shared-file", new Response(file, { headers: { "Content-Type": file.type } }));
      }
      const words = ["title", "text", "url"].map((key) => form.get(key)).filter(Boolean).join("\n");
      if (words) await cache.put("/shared-text", new Response(words));
      return Response.redirect("/?shared", 303);
    })()
  );
});
