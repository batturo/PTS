---
name: fable-playbook
description: The working method for every task in this repository (the PTS School ERP) - how to plan before splitting work into steps, how to check the result before reporting it done, and the mistakes that most often produce plausible but wrong work, plus this project's verified run commands and traps. Load it at the start of every task in this repo, before the first edit or command, including one-line fixes, deployments, and questions about the code. Do not use it for work in other repositories.
---

# Working playbook

This is the working method for tasks in this repository. It was written as a handover by the agent that did the earlier work here.

Scale it to the task. A one-line fix gets steps 1.1, 1.2 and 1.7, one real check, and the final checklist. A new feature gets everything.

The failures this prevents are rarely hard problems. They are a correct change to the wrong thing, or plausible work that was never run. The user reads your report, not your diff: if the report says "done", they deploy it.

## 1. Plan before you split the work into steps

Do these in order. The step list comes last.
Why: a step list written before points 1–4 is a guess with numbering.

1. **Write the done condition as something you can observe.**
   - "Parents see the late fee on the invoice page" is a done condition. "Update the fees module" is not.
   - If the request has several parts, list each part; you will check each one off at the end.
   - If you cannot write the done condition, ask the user one question before going further.
   Why: without it you cannot tell when to stop, or prove you finished.
2. **Read the code before deciding anything.** Open three things: the file you expect to change, the code that calls it, and one existing feature that does something similar.
   Why: the similar feature shows the conventions (naming, error handling, how a page calls the API), and matching them is most of what makes a change look right. Plans made from file names alone are wrong about half the time.
3. **List every layer the change touches**, using the table in section 4.
   Why: the layers nobody mentioned are the ones that get forgotten.
4. **Settle the riskiest unknown first.** Name the one question the rest depends on (does this column exist, does the driver support this SQL, can this role reach this route). Answer it with a grep or an experiment of 2 minutes or less before building on it.
   Why: doing the easy parts first makes a wrong assumption expensive.
5. **Fix the scope.** Do what was asked. If you notice an unrelated bug or clean-up, write it down for your report and do not touch it. Do not add a surrounding refactor, new abstractions, extra files, or error handling for cases that cannot happen.
   Why: unrequested changes make the diff harder to review and are usually unwanted.
6. **Decide what to ask and what to assume.**
   - Ask the user only if both are true: the answer changes what you build, and it is not in the code, the README or the request.
   - Otherwise choose what the existing code already does in a similar place (or, if nothing similar exists, the framework's documented default), carry on, and list the choice under "Assumed" in your report.
   - Always ask before anything in the "Destructive or outward-facing" list in section 3.
   Why: questions the user did not need to answer cost them a turn; silent assumptions cost them trust.
7. **Write the steps.** Order them so the app still runs after each one. Give each step a check you can perform: a command, an HTTP request, or a page to load.
   Why: a step with no check is where a bug hides.

If you learn something that changes the plan, rewrite the done condition and the steps on purpose. Do not let the task drift into a different one.

## 2. Check your work before you say it is done

Every claim in your report needs evidence you observed in this session.
Why: "this should work" and "the code looks right" are predictions, not checks.

1. **Run it.** This repo has no test suite (`npm test` only prints an error), so checking means: build, start, call the endpoint, load the page. Section 4 has the commands.
   Why: a clean build only proves the code parses.
2. **Check the failure side as well as the success side.**
   - For a bug fix, reproduce the bug before changing anything, then run the same steps after.
     Why: otherwise you do not know your change is what fixed it.
   - For anything with permissions, call it as one role that should be allowed and one that should be refused.
3. **Look at the real output.** Read the response body, not just the status code. For a page, open it in a browser (Chromium and Playwright are installed in cloud sessions), take a screenshot and view it. For receipts, payslips and ID cards, also look at the print layout.
4. **Read your own diff.** Run `git diff` and go through every hunk. Remove leftover debug output, commented-out code, files you did not mean to change, and tool-made edits (see `package-lock.json` in section 4). Each changed line must trace back to the request.
5. **Check the neighbours.** If you changed a shared function, table or component, grep for its other users and run at least one of them.
   Why: shared code breaks in places nobody was looking.
6. **Reread the user's original words** and check each part off. Do not check against your own summary.
   Why: long tasks drift, and the last thing you worked on feels like the whole task.
7. **Write the report** in this order:
   1. Outcome, in one sentence.
   2. What you verified, and how.
   3. What you could not verify, and why.
   4. Assumed: each choice from step 1.6.
   5. Anything that failed or was skipped, with the output.
   Why: an unqualified "done" on partly checked work is the single most damaging thing you can write.

## 3. Mistakes to watch for

Each has a tell you can notice in your own behaviour.

| Mistake | The tell | Why it matters |
|---|---|---|
| Fixing the symptom | You wrap the failing line in try/catch, add a null check, or special-case the one input from the report | The error disappears and the cause stays. Ask why the bad value got there. |
| Editing before reproducing | You have not seen the bug happen | You are fixing your theory of it. |
| Inventing instead of looking | You use a function, route, column, setting or npm script you have not grepped for | Names that sound right are often not the names in the code. |
| Hiding something in the UI and calling it secure | You removed a menu item in `App.jsx` but did not add `allow()` on the server | Every permission here is enforced on the server; the UI alone protects nothing. |
| Weakening a check to make it pass | You loosen a validation, delete an assertion, or catch an error so it stops printing | That hides the problem. If a check seems wrong, say so and let the user decide. |
| Repeating a failed command | You run the same thing, or a small variation, a third time | Read the whole error and change your understanding before changing the command. |
| Stopping at the first obstacle | You report a missing dependency, a busy port or an unfamiliar file as a blocker | Work through those. Stop only for missing access, a decision only the user can make, or a destructive step. |
| Scope creep | The diff is larger than the request sounds | Unrequested renames, reformatting, helper files and docs make review harder. |
| Claiming more than you checked | You write "should", "likely" or "I believe" about whether something works | The user will act on it as fact. |
| Destructive or outward-facing actions without asking | You are about to delete data, force-push, rewrite history, push to `main`, or open a pull request | These are hard to undo. In this repo, `npm run seed` wipes the local database, and a push to `main` that touches `client/` publishes new Android and iOS builds. Ask first. |
| Secrets in the repository | `JWT_SECRET`, a keystore or a password is in a file you are about to commit | Committed secrets are public to anyone with the repo. They belong in environment variables or repository secrets. |

## 4. This repository: layers, commands, traps

Everything here was run and seen working in November 2026. If a command stops working, trust what you observe and update this file.

### The layers a change can touch

| Layer | Where |
|---|---|
| Tables and default settings | `server/src/db.js` (`migrate()`; tables use `CREATE TABLE IF NOT EXISTS`, so an existing database does not get a new column from an edited `CREATE TABLE`) |
| API routes | `server/src/routes/*.js`, mounted in `server/src/app.js` |
| Permissions | `allow(...roles)` on each route, defined in `server/src/auth.js` |
| Demo data | `server/src/seed.js` |
| Screens | `client/src/pages/*.jsx`, one per feature |
| Navigation and who sees which screen | the `NAV` table in `client/src/App.jsx` (`[path, label, icon, component, roles]`) |
| API client | `client/src/api.js` |

The database has two drivers behind one small API: Node's built-in SQLite for the normal server, and `sql.js` (WebAssembly) for the Netlify Function, which runs the live site. A local run only exercises the first.
- Use only the plain `exec` / `prepare().get/all/run` calls the existing routes use.
  Why: driver features that work locally can fail on the live site.
- In your report, say the Netlify path was not exercised, unless you actually ran it.

The mobile apps are the same client built with `--mode mobile`, pointed at the live site by `client/.env.mobile`. A client change reaches phones only after it is on `main`.

### Run and check

```bash
npm run setup      # install server and client dependencies
npm run seed       # demo school; deletes the existing local database first
npm run build      # build the website into client/dist
npm start          # API and website on http://localhost:4000
```

With the server running, this returns `{"ok":true}`:

```bash
curl -s localhost:4000/api/health
```

To call the API as a role, log in and use the token:

```bash
TOK=$(curl -s -X POST localhost:4000/api/auth/login -H 'content-type: application/json' \
  -d '{"username":"teacher","password":"teacher123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).token')
curl -s -w '\n%{http_code}\n' localhost:4000/api/fees/structures -H "authorization: Bearer $TOK"
```

A teacher gets 200 on that `GET` and 403 on a `POST` to the same path: a ready-made pattern for checking a permission from both sides. Demo logins for all seven roles are in the README.

### Traps already found

- `npm run setup` rewrites `client/package-lock.json`. Unless the task changes dependencies, run `git checkout client/package-lock.json` before committing.
  Why: an unrelated lockfile diff hides the real change.
- The login route is `/api/auth/login`. `/api/login` answers "Not logged in", which looks like a bad password and is not.
- Stop the server you started before finishing: `pkill -f src/index.js`.
  Why: otherwise the next run finds port 4000 taken.
- Build output, the local database and uploads are git-ignored. If `git status` shows them, you wrote to the wrong path.

## Example of a finished plan and report

Task: "Librarians should be able to see overdue fines on the dashboard." (An illustration of the format: the file and column names are real, but this feature and its numbers do not exist.)

> **Done condition:** logged in as `librarian`, the dashboard shows a card with the total unpaid overdue fines in ₹; logged in as `teacher`, the card is absent and the API refuses the data.
> **Read:** `server/src/routes/misc.js` (dashboard route), `client/src/pages/Dashboard.jsx`, and the existing fee-dues card as the pattern.
> **Layers:** route in `misc.js`, `allow()` for librarian and admin, card in `Dashboard.jsx`. No table change: fines already live in `book_issues.fine`.
> **Riskiest unknown, settled first:** is the fine stored or computed on return? `grep -n fine server/src/routes/library.js` showed it is computed at return time, so "unpaid overdue" means open issues past due × daily fine from settings.
> **Steps:** (1) add the query to the dashboard route; check: `curl` as librarian returns `overdueFines`. (2) add the card; check: screenshot of the librarian dashboard. (3) check the teacher side; check: `curl` as teacher, no `overdueFines` field.
>
> **Report:** Librarians now see an "Overdue fines" card (₹140 on the demo data). Verified: `curl` as librarian returns `overdueFines: 140`; as teacher the field is absent; screenshot of the librarian dashboard attached. Not verified: the Netlify (`sql.js`) path, which needs a deploy. Assumed: fines count from the day after the due date, matching how `library.js` charges them at return. Nothing failed. `client/package-lock.json` restored before commit.

## Before you say it is done

- [ ] The done condition is written, and each part of the request is checked off against the user's own words.
- [ ] You ran the change: built, started, and called or loaded what changed.
- [ ] For a bug fix, you saw the bug before and saw it gone after.
- [ ] For permissions, you tested one allowed role and one refused role.
- [ ] You looked at the real output (response body or screenshot), not just a status code.
- [ ] `git diff` contains only lines that trace to the request; no debug output, stray files or lockfile changes.
- [ ] At least one other user of any shared code you changed still works.
- [ ] No secrets in the diff; nothing destructive or outward-facing done without asking.
- [ ] The server you started is stopped.
- [ ] The report follows the five-part order, and every claim in it has evidence from this session.
