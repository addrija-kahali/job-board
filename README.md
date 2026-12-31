# Job board starter

A small job board for an insiderOne work sample. It is made up: the jobs and
companies are not real.

## Run it

You need Node 20 or newer. There are no packages to install.

```
npm start      # then open http://localhost:3000
npm test       # runs the tests in test/
```

## What is here

- `server.js`: the web server. `GET /api/jobs?q=` lists jobs, `GET /` serves the page.
- `lib/jobs.js`: reading and searching the jobs. Pure functions.
- `jobs.json`: the jobs.
- `public/`: the page and its script.
- `test/`: tests, using Node's built-in test runner.

## Saved jobs

Choose **Save** on a listing and **Remove** in Saved jobs. Searching only
filters the main list. Reloading the page or restarting the server preserves
the saved list. Run `npm start` and use a second terminal for `npm test`.
The tests use temporary files.

- `POST /api/saved` accepts `{"jobId":"j1"}`. Repeating a save keeps one copy.
- `GET /api/saved` lists saved jobs in the order saved.
- `DELETE /api/saved/j1` removes that job.

All three return the current list of job objects on success. Invalid JSON or
a missing or invalid jobId returns 400. An unknown job ID returns 404.

The server stores only unique IDs in `saved.json` so listing details stay
current when the catalogue changes. The small file is updated synchronously
by one server process. Everyone shares one list. Next, I would give each
student a private list tied to their account.

**Tool disclosure.**

## AI Tool Usage

I used OpenAI Codex to assist with implementing the JSON persistence and automated tests.

I implemented the saved jobs API and Frontend Interactions but used OpenAI for help when I got stuck in some parts.

I reviewed the generated implementation against the assignment
requirements, refined code formatting, and verified that the
application retained the original starter structure and port
configuration.

I manually tested saving, removing, searching and persistence
after page reloads.
