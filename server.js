// A small job board: a JSON API and one page. Run with `npm start`.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import { savedJobs } from "./lib/saved.js";
import { findJob, loadJobs, searchJobs } from "./lib/jobs.js";

const PORT = Number(process.env.PORT ?? 3000);

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

export function createApp(
  filePath = fileURLToPath(new URL("./saved.json", import.meta.url)),
) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "GET" && url.pathname === "/api/jobs") {
        const jobs = await loadJobs();
        return sendJson(res, 200, searchJobs(jobs, url.searchParams.get("q")));
      }
      const remove =
        req.method === "DELETE" &&
        url.pathname.match(/^\/api\/saved\/([^/]+)$/);
      if (
        remove ||
        (url.pathname === "/api/saved" && ["GET", "POST"].includes(req.method))
      ) {
        let id = remove?.[1];
        if (req.method === "POST") {
          let body = "";
          req.setEncoding("utf8");
          for await (const chunk of req) {
            body += chunk;
            if (body.length > 4096)
              return sendJson(res, 413, { error: "Request too large" });
          }
          try {
            id = JSON.parse(body)?.jobId;
          } catch {
            return sendJson(res, 400, { error: "Invalid JSON" });
          }
          if (typeof id !== "string" || !id.trim()) {
            return sendJson(res, 400, {
              error: "jobId must be a non-empty string",
            });
          }
        }
        const jobs = await loadJobs();
        if (req.method !== "GET" && !findJob(jobs, id)) {
          return sendJson(res, 404, { error: "Unknown job ID" });
        }
        return sendJson(res, 200, savedJobs(filePath, jobs, req.method, id));
      }
      if (
        req.method === "GET" &&
        (url.pathname === "/" || url.pathname === "/app.js")
      ) {
        const file = url.pathname === "/" ? "index.html" : "app.js";
        const type = file.endsWith(".html") ? "text/html" : "text/javascript";
        const body = await readFile(
          new URL(`./public/${file}`, import.meta.url),
        );
        res.writeHead(200, { "content-type": `${type}; charset=utf-8` });
        return res.end(body);
      }
      sendJson(res, 404, { error: "Not found" });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { error: "Something went wrong" });
    }
  });
}

// Started directly (npm start), not imported by a test.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  createApp().listen(PORT, () =>
    console.log(`Job board on http://localhost:${PORT}`),
  );
}
