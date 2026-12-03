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

Expired sessions are also removed hourly if you install the trigger once: run `installCleanupTrigger` from the Apps Script editor.

## Pages

| Page | Who uses it |
|---|---|
| `index.html` | Members: sign in with phone + PIN, see TATIDO progress |
| `admin.html` | Admins: sign in with Google, find a member, record a purchase |

Opening the admin panel needs two more Script Properties and a secret:

| Name | Where it goes | What it is |
|---|---|---|
| `GOOGLE_CLIENT_ID` | Script Property **and** the `TATIDO_GOOGLE_CLIENT_ID` repo secret | the OAuth client ID the admin page signs in with |
| `TATIDO_GOOGLE_CLIENT_ID` | GitHub secret | injected into `admin.html` as `data-google-client-id` at deploy |

Create the OAuth client in Google Cloud Console → Credentials → OAuth client ID → Web application, and add your Pages URL as an authorised JavaScript origin.

Then open the Apps Script editor and run **`setupAuthorization`** once from the function picker. It requests the scopes the deployment needs — in particular `UrlFetchApp`, which fetches Google's signing keys and is only requested the first time it is used — and prints a short report of what is configured. If you skip it, the first admin sign-in fails with an authorization error rather than a useful message.

## Who can see the data

The spreadsheet **is** an access boundary. Anyone with view access to it can read every sheet, including member phone numbers, admin emails, and session token hashes. View access does not let them change data through the API — every authorization check happens server-side — but it does let them read the raw rows. Share the spreadsheet only with people who should see that data.

## Testing

There are two loops, and they answer different questions. Use the first one most of the time.

| | `npm run dev` | `/dev` deployment |
|---|---|---|
| Runs on | your machine, Node | Google's servers, Apps Script |
| Spreadsheet | fake, in memory | a real Google Sheet |
| Speed | instant | a few seconds per `clasp push` |
| Proves | UI, request/response shape, your logic | real `SpreadsheetApp`, quotas, locking |

### Loop 1 — `npm run dev` (use this one while building)

```bash
npm run dev
```

You should see:

```
Build selesai: dist/apps-script/Code.gs
Sheet siap: ya
Aplikasi lokal: http://localhost:8787
API lokal    : http://localhost:8787/api
```

Then open **http://localhost:8787**. The page calls the API and shows `Terhubung`, the sheet count, and a timestamp. If you see `Belum dikonfigurasi`, the page was opened as a file instead of through the server.

What is actually running: the same `Code.gs` you deploy, loaded into Node with `SpreadsheetApp`, `PropertiesService`, `LockService` and friends replaced by fakes. So the request pipeline — `parseParams`, `runAction`, error codes — is genuinely the production code. Only the spreadsheet is fake.

Iterate by editing and refreshing. For `web/` changes that is enough; for `src/` changes re-run `npm run dev`, because the bundle is rebuilt on start.

You can also curl it:

```bash
curl http://localhost:8787/api
curl -X POST -d "action=skeleton" http://localhost:8787/api
```

If port 8787 is taken, run `PORT=8788 npm run dev`.

**What this cannot tell you:** that the real spreadsheet behaves the same. Field types, date handling, quotas, and locking between separate executions only exist in Apps Script. That is what loop 2 is for.

### Loop 2 — the `/dev` deployment (run before you ship)

Use a **throwaway spreadsheet**, so a mistake never touches member data.

1. Create a test spreadsheet, copy its ID from the URL.
2. Apps Script → Project Settings → Script Properties → set `SPREADSHEET_ID` to that test ID.
   Why this works: the deployed web app has no active document, so `openById` is used and this property wins even though the script is bound to the production sheet (ADR-0011).
3. `npm run build && npx clasp push`
4. Deploy → **Test deployments** → copy the URL ending in `/dev`.
5. Reload that `/dev` URL after each `clasp push`. It always serves the most recently saved code, is only reachable by editors, and never creates a version customers can see.

**When you are done, set `SPREADSHEET_ID` back to the production spreadsheet.** This is the only way test and real data can mix, and no code prevents it.

`clasp run <functionName>` also exists for calling one function once, but it needs extra OAuth setup and skips the web app path entirely, so `/dev` is usually faster.

## Deploy

Deployment runs through GitHub Actions: tests, build, smoke test, `clasp push`, version deploy, and frontend publication to GitHub Pages. Required secrets:

| Secret | Contents | Where to get it |
|---|---|---|
| `CLASPRC_JSON` | the whole file | `npx clasp login`, then copy `~/.clasprc.json` |
| `TATIDO_SCRIPT_ID` | the project's script ID | Project Settings → Script ID, or the `<ID>` in `script.google.com/home/projects/<ID>/edit` |
| `TATIDO_DEPLOYMENT_ID` | one published version | the `<ID>` in the web app URL `.../macros/s/<ID>/exec` |
| `TATIDO_API_URL` | the web app URL | that same `/exec` URL in full |

The script ID and the deployment ID are different things at different levels. The script ID identifies the **project** and is what `clasp push` uploads to; you get it from `.clasp.json` after `clasp clone`. The deployment ID identifies **one published version** of that project and is what `clasp deploy` targets; it only exists after you have deployed at least once.

Do not use the `@HEAD` deployment for `--deploymentId`. `clasp deployments` labels the auto-managed test deployment `@HEAD`, and it always serves the latest code, so it cannot be pinned. Create a real deployment (Deploy → New deployment → Web app) and use the ID from its `/exec` URL.

`--deploymentId` is used so the deployment URL does not change on every push. Without it, each push mints a new URL and the frontend would point at a stale version.

The repo must be public to keep GitHub Pages free. That means the code and API shape are readable by anyone, so security rests on server-side permission checks, not on obscurity. The Spreadsheet ID lives in Script Properties, not in the repo.
