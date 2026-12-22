// If the text links to a GitHub repo, ask GitHub itself what is really there.
export async function githubRecord(text) {
  const match = text.match(/github\.com\/([\w-]+)\/([\w.-]*[\w-])/i);
  if (!match) return null;
  const name = `${match[1]}/${match[2].replace(/\.git$/, "")}`;

  try {
    const get = (path) =>
      fetch(`https://api.github.com/repos/${name}${path}`, { signal: AbortSignal.timeout(8000) });
    const repoResponse = await get("");
    // missing, private or rate limited: we learn nothing, so say nothing
    if (!repoResponse.ok) return null;
    const repo = await repoResponse.json();
    const commitResponse = await get("/commits?per_page=100");
    const commits = commitResponse.ok ? (await commitResponse.json()).length : null;

    return {
      title: `GitHub record for ${repo.full_name}`,
      url: repo.html_url,
      record: true,
      text: [
        `Created: ${repo.created_at}. Last push: ${repo.pushed_at}.`,
        commits === null ? "" : `Commits on the main branch: ${commits === 100 ? "100 or more" : commits}.`,
        `Stars: ${repo.stargazers_count}. Forks: ${repo.forks_count}.`,
        repo.fork ? "This repo is a copy (fork) of someone else's." : "",
        `Description written by the owner: ${repo.description || "none"}`,
      ].join(" "),
    };
  } catch {
    return null;
  }
}
