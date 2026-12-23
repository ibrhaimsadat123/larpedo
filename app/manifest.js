// Lets a phone install Larpedo like an app, and share screenshots and links into it.
export default function manifest() {
  return {
    name: "Larpedo: real or LARP?",
    short_name: "Larpedo",
    description: "Paste a bold claim. Larpedo hunts down the evidence.",
    start_url: "/",
    display: "standalone",
    background_color: "#03141f",
    theme_color: "#0f7180",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    // puts Larpedo in the Android share menu
    share_target: {
      action: "/share",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [{ name: "media", accept: ["image/*", "video/*", "audio/*"] }],
      },
    },
  };
}
