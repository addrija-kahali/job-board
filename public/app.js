const list = document.querySelector("#jobs");
const savedList = document.querySelector("#saved");
const search = document.querySelector("#search");
const error = document.querySelector("#error");
let jobs = [];
let saved = [];
let busy = false;

async function request(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function row(job, removing) {
  const li = document.createElement("li");
  const details = document.createElement("div");
  const title = document.createElement("strong");
  title.textContent = job.title;
  details.append(title);
  for (const text of [
    job.company,
    job.location + " · ₹" + job.stipend.toLocaleString("en-IN") + "/month",
  ]) {
    const line = document.createElement("span");
    line.textContent = text;
    details.append(line);
  }
  const button = document.createElement("button");
  const alreadySaved = !removing && saved.some((item) => item.id === job.id);
  button.textContent = removing ? "Remove" : alreadySaved ? "Saved" : "Save";
  button.setAttribute("aria-label", button.textContent + " " + job.title);
  button.disabled = busy || alreadySaved;
  button.onclick = () => update(job.id, removing);
  if (!removing) {
    const badge = document.createElement("i");
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = job.company
      .split(" ")
      .map((word) => word[0])
      .join("");
    li.append(badge);
  }
  li.append(details, button);
  return li;
}

function render() {
  list.replaceChildren(...jobs.map((job) => row(job, false)));
  savedList.replaceChildren(...saved.map((job) => row(job, true)));
  if (!jobs.length) list.textContent = "No matching jobs.";
  document.querySelector("#count").textContent = jobs.length;
  document.querySelector("#number").textContent = saved.length;
  document.querySelector("#total").textContent = saved.length;
}

async function update(jobId, removing) {
  busy = true;
  error.textContent = "";
  render();
  try {
    saved = removing
      ? await request("/api/saved/" + encodeURIComponent(jobId), {
          method: "DELETE",
        })
      : await request("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jobId }),
        });
  } catch (err) {
    error.textContent = "Could not update saved jobs. " + err.message;
  } finally {
    busy = false;
    render();
  }
}

let latest = 0;
async function show() {
  const version = ++latest;
  try {
    const results = await request(
      "/api/jobs?q=" + encodeURIComponent(search.value),
    );
    if (version !== latest) return;
    jobs = results;
    render();
  } catch {
    if (version === latest)
      error.textContent = "Could not load jobs. Try refreshing.";
  }
}

try {
  saved = await request("/api/saved");
  search.addEventListener("input", show);
  await show();
} catch {
  error.textContent = "Could not load saved jobs. Try refreshing.";
}
