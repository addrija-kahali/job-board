import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { findJob } from "./jobs.js";

// Keep each tiny read-modify-write synchronous so requests cannot interleave.
export function savedJobs(file, jobs, method, id) {
  let ids;
  try {
    ids = new Set(JSON.parse(readFileSync(file, "utf8")));
  } catch (err) {
    if (err.code !== "ENOENT") throw err;
    ids = new Set();
  }

  const before = ids.size;
  if (method === "POST") ids.add(id);
  if (method === "DELETE") ids.delete(id);
  if (ids.size !== before) {
    writeFileSync(file + ".tmp", JSON.stringify([...ids]));
    renameSync(file + ".tmp", file);
  }
  return [...ids].map((key) => findJob(jobs, key)).filter(Boolean);
}
