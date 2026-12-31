# Folio

A calm, private planner that you and your AI assistants can share. It runs in your own Google Cloud project, and all of its data lives in a Google Sheet you own.

![Folio's year, month, day and review screens, with sample data](docs/images/overview.png)

## Why it exists

Most planners are closed boxes: an AI assistant can't read them, or can change anything without asking. Folio keeps the data in a plain spreadsheet, so any assistant that can use Google Sheets can work with it. Assistants add suggestions to a **Proposals** tab, and you accept or reject them in the app.

## What it does

- **Year:** six life areas by four quarters, each marked main focus, steady or light
- **Month, Week, Day and Today** views, designed for a phone
- **Daily routine** that you can tick, move or skip for one day without changing the usual plan
- **Day modes** for travel, late nights, hard days and restarting after a trip
- **Three-move rule:** a task moved three times is marked "Do, shrink or drop"
- **Review inbox** for AI suggestions
- **Sync** every 15 seconds while open, with a choice if the same item changed in two places

## Try it without an account

You need [Node.js](https://nodejs.org) 22 or later.

```
node scripts/preview.mjs
```

Open http://localhost:8123. It uses made-up data and forgets your changes when you stop it.

## Set up your own

Allow about an hour. You need a Google account and a Google Cloud project with billing turned on. Google may charge you, so set a budget alert first.

1. **Create the workbook.** Upload `template/Folio-template.xlsx` to Google Drive, open it with Google Sheets, then choose File > Save as Google Sheets. Keep the tab names and headers. For another year, run `python3 scripts/make-template.py 2028` first.
2. **Copy the spreadsheet ID:** the part of its address between `/d/` and `/edit`.
3. **Deploy.** Open [Google Cloud Shell](https://shell.cloud.google.com), get this repository, then run:
   ```
   bash scripts/deploy.sh YOUR_PROJECT_ID YOUR_SPREADSHEET_ID
   ```
   You can add a region and a year at the end, such as `europe-west2 2028`.
4. **Share the workbook** as Editor with `folio-sheet@YOUR_PROJECT_ID.iam.gserviceaccount.com`. Keep general access restricted.
5. **Turn on private sign-in.** In Google Cloud, open Cloud Run > folio > Security. Keep "Require authentication" and "Identity and Access Management (IAM)", tick "Identity-Aware Proxy (IAP)", then redeploy. For a personal account without an organisation, you also need to:
   - fill in the consent screen under Google Auth Platform, with the audience set to **External**
   - add your own email under Audience > Test users
   - open Security > Identity-Aware Proxy > folio > Settings, choose **Custom OAuth**, click **Auto Generate Credentials**, then save
6. **Give yourself access:**
   ```
   bash scripts/grant-access.sh YOUR_PROJECT_ID
   ```
7. **Check it.** Sign in, add a task, and find its row in the Entries tab.

To update Folio later, run the deploy command again.

## How it works

```
Phone or browser
      |  Google sign-in (Identity-Aware Proxy)
Cloud Run: server.mjs      checks the signed identity and the owner's email
      |  short-lived token, spreadsheets only
Google Sheet               the single source of truth
      |  Google Sheets connector
Claude, ChatGPT, Gemini    read rows, add proposals
```

| File | Purpose |
|---|---|
| `app/index.html` | The whole interface, with no framework |
| `app/server.mjs` | Sign-in check, sheet access and saving |
| `app/model.mjs` | Turns rows into planner data and back, and rejects bad input |
| `app/test.mjs` | Checks that run before every deployment |
| `template/` | Sample workbook and preview data |
| `docs/for-ai-assistants.md` | Rules to give your assistant, with example scheduled prompts |
| `docs/lessons-learned.md` | What went wrong while building it, and the fixes |

## Privacy and security

- Only the Google account that ran the deploy script can open the app.
- There are no passwords or keys in this repository, and the scripts don't create any key files.
- The app acts through a separate service account that can only use spreadsheets shared with it.
- Any AI tool you connect to your Google Sheets can read the planner, so connect with care.
- Never commit your own workbook or planner data.

## Limits

- It is for one person and one year at a time.
- It holds 5,000 entries. Other tabs hold 500 rows.
- It doesn't read Google Calendar itself. A scheduled assistant can do that (see `docs/for-ai-assistants.md`).
- This public version was generalised from a private planner that is in daily use. The app has been tested with sample data, but the setup steps have not yet been run from start to finish on a new Google account. Please report anything that doesn't match.

## Credits

Designed and directed by its owner, a non-engineer, and built with ChatGPT and Claude.
