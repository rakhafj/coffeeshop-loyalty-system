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
3. Set the Script Property `SPREADSHEET_ID` to the spreadsheet ID.
4. Run `npm run build && npx clasp push`.
5. Deploy as a Web App (Execute as: Me, Who has access: Anyone) and copy the deployment URL.
6. Fill the `Admins` sheet with the first Admin's email.

Step 3 is not optional even for a bound script: **a bound script loses its "active spreadsheet" when it runs as a web app**, so the deployment falls back to `openById`. Running `provisionSheets` from the editor uses the bound spreadsheet and needs no property.

The five sheets do not need to be created by hand: the first API request creates any missing sheet, inside a lock. The `provisionSheets` function is still available if you want to set them up ahead of time.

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
