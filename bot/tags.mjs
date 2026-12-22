// The bot, so far: find the newest tag, read the post above it, check it,
// and show the reply here. It does NOT post anything yet.

const handle = process.env.BLUESKY_HANDLE;
const password = process.env.BLUESKY_APP_PASSWORD;
const server = "https://bsky.social/xrpc";
const site = "https://larpedo.vercel.app";

// 1. log in
const login = await fetch(`${server}/com.atproto.server.createSession`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ identifier: handle, password }),
});
if (!login.ok) stop(`Login failed: ${(await login.json()).message}`);
const { accessJwt } = await login.json();
const auth = { authorization: `Bearer ${accessJwt}` };
console.log("Logged in as", handle);

// 2. find the newest tag
const list = await fetch(`${server}/app.bsky.notification.listNotifications?limit=50`, { headers: auth });
const { notifications } = await list.json();
const tag = notifications.find((n) => n.reason === "mention"); // newest comes first
if (!tag) stop("No tags yet.");
console.log(`\n@${tag.author.handle} tagged you: ${tag.record.text}`);

// 3. read the post they replied to. That is the claim.
//    If they didn't reply to anything, check their own words instead.
let claim = tag.record.text.replace(`@${handle}`, "").trim();
const parent = tag.record.reply?.parent.uri;
if (parent) {
  const res = await fetch(`${server}/app.bsky.feed.getPosts?uris=${encodeURIComponent(parent)}`, { headers: auth });
  const post = (await res.json()).posts[0];
  if (!post) stop("The post above the tag was deleted.");

  // a post can be words, pictures or both
  const pictures = post.embed?.images ?? post.embed?.media?.images ?? [];
  const words = [post.record.text];
  if (pictures.length > 0) words.push(await readPicture(pictures[0])); // only the first one, to save budget
  claim = words.filter(Boolean).join("\n").slice(0, 5000);
  if (claim.length < 10) stop("There are no words to check in that post.");
}
console.log(`Checking: ${claim}\n`);

// 4. ask the website to check it (this uses one of your 5 checks for today)
const check = await fetch(`${site}/api/check`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ text: claim }),
});
if (!check.ok) stop((await check.json()).error);

// the website sends one line of JSON for each thing that happens
const events = (await check.text()).trim().split("\n").map((line) => JSON.parse(line));
const problem = events.find((e) => e.type === "error");
if (problem) stop(problem.error);
const result = events.find((e) => e.type === "result" && e.index === 0)?.result; // the main claim
if (!result) stop("Nothing to check in that post.");
if (result.verdict === "failed") stop(`Check failed, so there is nothing to post: ${result.reason}`);

// 5. write the reply. Bluesky allows 300 characters.
const reply = writeReply(result);
console.log("----- the reply would be -----");
console.log(reply);
console.log(`------------------------------ (${[...reply].length} of 300 characters)`);

// sends the picture to the website's screenshot reader
async function readPicture(picture) {
  let res = await fetch(picture.fullsize);
  let bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > 2_000_000) {
    res = await fetch(picture.thumb); // the smaller copy
    bytes = Buffer.from(await res.arrayBuffer());
  }
  const image = `data:${res.headers.get("content-type")};base64,${bytes.toString("base64")}`;
  const read = await fetch(`${site}/api/read`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ image }),
  });
  const data = await read.json();
  if (!read.ok) console.log(`Couldn't read the picture: ${data.error}`);
  return data.text ?? "";
}

function writeReply({ verdict, reason, sources }) {
  const labels = {
    backed_up: "BACKED UP",
    contradicted: "CONTRADICTED",
    misleading: "MISLEADING",
    disputed: "DISPUTED",
    self_reported: "ONLY THEIR WORD",
    no_proof: "NO PROOF FOUND",
    cant_check: "CAN'T BE CHECKED",
    needs_name: "NEEDS A NAME",
  };
  const top = `Larpedo: ${labels[verdict] ?? "NO PROOF FOUND"}`;
  const link = sources.find((s) => s.type === "independent")?.url;
  const bottom = link ? `\n\nSource: ${link}` : "";

  // shorten the explanation so everything fits
  const room = 300 - [...top].length - [...bottom].length - 2;
  let why = [...reason];
  if (why.length > room) why = [...why.slice(0, Math.max(room - 1, 0)), "…"];
  return `${top}\n\n${why.join("")}${bottom}`;
}

function stop(message) {
  console.log(message);
  process.exit();
}
