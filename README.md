# Tatido Loyalty

A loyalty app for the Tatido coffee shop, built on Google Sheets and Google Apps Script.

Domain vocabulary is defined in [GLOSSARY.md](GLOSSARY.md). Architectural decisions live in [docs/adr](docs/adr/), and the work plan lives in [docs/specs](docs/specs/).

## Structure

```
src/domain/      pure domain core: no SpreadsheetApp, testable in Node
src/adapters/    the only code that touches Google APIs
src/api/         request parsing and response shaping
src/main.gas.js  doGet/doPost entry points and sheet provisioning
web/             static frontend (GitHub Pages)
tests/           domain core tests at the same seam
scripts/         bundle build and smoke test
```

The domain core never imports a Google API. Platform dependencies are injected, so business rules can be tested without Apps Script.

## Development

```bash
npm install
npm test          # domain core tests
npm run build     # bundle to dist/apps-script/Code.gs
npm run smoke     # run the built bundle against stubbed Apps Script globals
npm run verify    # all three, in order
node scripts/check-deps.mjs   # assert the domain core never touches Google APIs
```

`npm install` needs dev dependencies. If the environment sets `NODE_ENV=production`, run `npm install --include=dev`.

## One-time setup

These steps need access to the owner's Google account and cannot be automated from the repo:

1. Create an Apps Script project **bound to the spreadsheet** (open the sheet → Extensions → Apps Script). A bound project needs no `SPREADSHEET_ID` when run from the editor, because the script can reach its container directly.
2. If you need to work from a terminal instead, clone the bound project (`npx clasp clone <scriptId>`) and fill in `scriptId` in `.clasp.json` (see `.clasp.json.example`). `clasp` can clone a bound script but cannot create one.
3. **Set `"rootDir": "dist/apps-script"` in `.clasp.json`.** The build writes `Code.gs` and `appsscript.json` there. With the default root, clasp looks for `appsscript.json` in the repo root and fails with `no such file or directory`.
4. Set the Script Property `SPREADSHEET_ID` to the spreadsheet ID.
5. Run `npm run build && npx clasp push`.
6. Deploy as a Web App (Execute as: Me, Who has access: Anyone) and copy the deployment URL.
7. Fill the `Admins` sheet with the first Admin's email.

Step 4 is not optional even for a bound script: **a bound script loses its "active spreadsheet" when it runs as a web app**, so the deployment falls back to `openById`.

The five sheets do not need to be created by hand: the first API request creates any missing sheet, inside a lock.

## The Tatido menu

Because the script is bound to the spreadsheet, it adds a **Tatido** menu next to Help. Reopen the spreadsheet if it does not appear yet — `onOpen` runs when the document opens.

| Item | What it does |
|---|---|
| Check sheets | Creates missing sheets and reports any header that differs |
| Clean expired sessions | Deletes expired `Sessions` rows |
| Summary | Active members, total stamps, vouchers issued and redeemed |
| Open app | Opens the deployed web app (needs Script Property `APP_URL`) |

A sheet whose header does not match the schema is **reported, never repaired** (ADR-0012). Overwriting row 1 would orphan the columns below it, and the owner edits these sheets directly. To start over, rename the offending sheet and run Check sheets again.

Expired sessions are also removed hourly if you install the trigger once: run `pasangTriggerPembersihan` from the Apps Script editor.

## Who can see the data

The spreadsheet **is** an access boundary. Anyone with view access to it can read every sheet, including member phone numbers, admin emails, and session token hashes. View access does not let them change data through the API — every authorization check happens server-side — but it does let them read the raw rows. Share the spreadsheet only with people who should see that data.

## Testing

Two loops, for two different questions.

### Fast loop: `npm run dev`

```bash
npm run dev     # build, then serve on http://localhost:8787
```

Serves `web/` and runs the **real** handlers — `parseParams`, `runAction`, error mapping — against an in-memory fake spreadsheet. Good for UI work and for request/response shape. Change a file, refresh the browser.

What it does **not** prove: real `SpreadsheetApp` behaviour, quotas, and locking across executions. Those only exist in Apps Script.

### Real loop: the `/dev` deployment

Use a throwaway spreadsheet so mistakes never touch member data.

1. Create a test spreadsheet, copy its ID from the URL.
2. In Apps Script → Project Settings → Script Properties, set `SPREADSHEET_ID` to that test ID. Because the web app has no active document, `openById` wins and the deployment reads the test sheet even though the script is bound to the real one.
3. `npm run build && npx clasp push`
4. Deploy → **Test deployments** → copy the URL ending in `/dev`. It runs the most recently saved code and is only reachable by editors, so it never affects customers.
5. Reload the `/dev` URL after each `clasp push`. No new version, no real deploy.

When you are done, point `SPREADSHEET_ID` back at the production spreadsheet. Forgetting this is the one way to mix test and real data, so it is worth a note to yourself.

`clasp run <functionName>` also exists for invoking a single function once, but it needs extra OAuth setup and does not exercise the web app path, so the `/dev` URL is usually faster.

## Deploy

Deployment runs through GitHub Actions: tests, build, smoke test, `clasp push`, version deploy, and frontend publication to GitHub Pages. Required secrets:

| Secret | Contents |
|---|---|
| `CLASPRC_JSON` | contents of `~/.clasprc.json` from `npx clasp login` |
| `CLASPRC_SCRIPT_ID` | Apps Script project script ID |
| `CLASPRC_DEPLOYMENT_ID` | deployment id whose URL the frontend uses |
| `TATIDO_API_URL` | web app deployment URL, injected into `data-api-url` at deploy time |

`--deploymentId` is used so the deployment URL does not change on every push. Without it, the frontend would point at a stale version.

The repo must be public to keep GitHub Pages free. That means the code and API shape are readable by anyone, so security rests on server-side permission checks, not on obscurity. The Spreadsheet ID lives in Script Properties, not in the repo.
