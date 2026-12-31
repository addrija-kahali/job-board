import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { createApp } from "../server.js";

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "jobs-"));
  let server;
  async function start() {
    server = createApp(join(dir, "saved.json")).listen(0, "127.0.0.1");
    await once(server, "listening");
  }
  const stop = () => new Promise((resolve) => server.close(resolve));
  await start();
  t.after(async () => {
    await stop();
    await rm(dir, { recursive: true });
  });

  async function call(method = "GET", body, suffix = "", status = 200) {
    const url =
      "http://127.0.0.1:" + server.address().port + "/api/saved" + suffix;
    const response = await fetch(url, { method, body });
    assert.equal(response.status, status);
    return response.json();
  }
  return {
    call,
    save: (jobId) => call("POST", JSON.stringify({ jobId })),
    remove: (id) => call("DELETE", undefined, "/" + id),
    async restart() {
      await stop();
      await start();
    },
  };
}

test("concurrent saves keep distinct jobs and one copy per ID", async (t) => {
  const { call, save } = await fixture(t);
  assert.deepEqual(await call(), []);
  await Promise.all([save("j1"), save("j1"), save("j2")]);
  const jobs = await call();
  assert.deepEqual(jobs.map((job) => job.id).sort(), ["j1", "j2"]);
  assert.equal(
    jobs.find((job) => job.id === "j1").title,
    "Data Analyst Intern",
  );
});

test("saves and removals survive restarts", async (t) => {
  const { call, save, remove, restart } = await fixture(t);
  await save("j1");
  const both = await save("j2");
  await restart();
  assert.deepEqual(await call(), both);
  await remove("j1");
  await remove("j1");
  await restart();
  assert.deepEqual(
    (await call()).map((job) => job.id),
    ["j2"],
  );
});

test("invalid requests leave saved jobs intact", async (t) => {
  const { call, save } = await fixture(t);
  const original = await save("j1");
  for (const body of ["{", "null", "{}", '{"jobId":42}', '{"jobId":" "}']) {
    assert.ok((await call("POST", body, "", 400)).error);
  }
  const unknown = { error: "Unknown job ID" };
  assert.deepEqual(await call("POST", '{"jobId":"missing"}', "", 404), unknown);
  assert.deepEqual(await call("DELETE", undefined, "/missing", 404), unknown);
  assert.deepEqual(await call(), original);
});
