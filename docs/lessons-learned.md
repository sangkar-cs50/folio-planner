# What we learned building Folio

Folio was built in December 2026 by a non-engineer working with two AI assistants. ChatGPT designed the first version and its deployment script. Claude tested, repaired, deployed and extended it. These notes are for anyone trying something similar.

## How it developed

1. **Plan first.** Yearly goals became six areas, four quarters, a typical week and a January plan, before any tool was chosen.
2. **Try the obvious tool.** A Notion hub held everything but felt too clunky to use every day.
3. **Prototype the feel.** ChatGPT built Folio as a small web app. The calm layout was the part worth keeping.
4. **Separate the app from the data.** The first version kept its data where only one assistant could reach it. Moving the data to a Google Sheet let every assistant work with it.
5. **Host it privately.** The app moved to Google Cloud Run, behind Google sign-in.
6. **Use it, then fix it.** Real use found faults and missing features within hours.
7. **Add routines.** A daily rollover and a weekly review now run by themselves.

## Faults found, and what they taught us

| What happened | Cause | Lesson |
|---|---|---|
| New tasks couldn't be saved | Spare rows held FALSE in the Done column, so the sheet looked full | Test with the real data, not just a tidy sample |
| One odd row stopped the whole planner | Any invalid row was treated as fatal | Skip bad rows, show where they are, and keep going |
| The first build was refused | New permissions hadn't taken effect yet | Wait and retry before changing anything |
| The app wouldn't start | Its files were readable only by the administrator | Test under the same restricted user as in production |
| A retry skipped the deployment | The script assumed an existing service was a working one | Scripts should be safe to run again after a failure |
| Sign-in failed with "Empty Google Account OAuth client ID(s)/secret(s)" | Personal Google accounts need a consent screen and their own sign-in details | Allow for the steps that only the account owner can do |
| A task vanished after its time was edited | Sheets had stored the time as a number | Accept the forms a spreadsheet really produces |
| The planner would have stopped at 500 rows | A limit that suited the sample | Work out when real use will reach each limit |
| A deleted reminder came back | It was removed from the calendar but not from an old to-do list | Keep one source of truth, and retire the old ones |

## Working with more than one AI

- **Give each a clear job.** One designed and drafted. The other had the browser access to deploy and test.
- **A second reviewer pays off.** The script passed its own checks, and still had a fault that would have stopped new tasks being saved.
- **Share data, not chats.** A plain spreadsheet with clear rules worked better than connecting assistants to each other.
- **Suggest, then accept.** Assistants propose and the person decides. Only the narrow daily rollover changes tasks without asking.
- **Keep consent with the person.** Accepting terms, granting sign-in access and making things public stayed with the owner.
- **Ask what was actually tested.** "It should work" and "I saw it work" are different answers.

## If we did it again

- Start with the shared data and its rules, then design the screens.
- Keep personal text out of the code from the first day. Removing it later took real effort.
- Decide early which list is the real one.
