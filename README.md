# C0VE

A game hub for Chromebooks, with Krillion, Hold the Lagoon, Levels, Puffer Party, BombParty, PolyTrack Ranked, Aura, Chess, Arena and WorldGuessr. It runs on Google Apps Script: players make a C0VE account (username + password, no Google account needed), and their saves, profiles and leaderboard spots are kept in the owner's Google Drive.

The site lives in this repo. The Apps Script pulls it from here, so pushing to `main` updates C0VE within about 10 minutes.

## What's where

| Path | What it is |
| --- | --- |
| `apps-script/Code.gs` | The script. Paste it into the Apps Script project (see Setup) |
| `apps-script/site/` | Built files the script serves: `index.cove` (the hub) and `krillion.cove` (Krillion's backup copy). Made by `tools/build_gas.py`, don't edit by hand |
| `apps-script/src/acct-gas.js` | How the hub talks to the script: C0VE accounts, saves, leaderboards, loading games |
| `web/` | The site's source: the hub (`index.html`, `wall.css`, `wall.js`), the games and the theme music. It also works on its own as a GitHub Pages + Firebase site (see `web/README.md`) |
| `tools/build_gas.py` | Rebuilds `apps-script/site/` from `web/`. Run it after changing anything in `web/` (except the games and music, which the script reads straight from `web/`) |

Krillion itself comes from its own repo, [nathan-vincent-dev/krillion-answers](https://github.com/nathan-vincent-dev/krillion-answers). The script puts it together from there, and falls back to `apps-script/site/krillion.cove` if that repo can't be read.

## Setup (about 5 minutes)

1. At script.google.com, click **New project** and name it `C0VE`.
2. Delete the few lines in `Code.gs`, paste in everything from [`apps-script/Code.gs`](apps-script/Code.gs) (open it, then **Copy raw file** at the top right), and press **Ctrl+S**.
3. Pick `setupCheck` from the function list in the toolbar and click **Run**. Allow the permissions it asks for. The log should say `OK` once for each file (twelve of them).
4. **Deploy → New deployment** → gear → **Web app**. Execute as: **Me**. Who has access: **Anyone**. **Deploy**, then copy the **Web app URL**. That's C0VE's link.
5. Open the link and create your account first: the first account made is the admin (news pop-ups, removing players from the Wall of Fame).

## Updating

- **Site changes:** push to `main`. C0VE picks them up within about 10 minutes. To see them right away, run `clearSiteCache` in the script editor.
- **A new `Code.gs`:** paste it over the old one and save. Then **Deploy → Manage deployments** → pencil → Version: **New version** → **Deploy**. The link stays the same.

## Good to know

- **Who can get in:** anyone with the link. They make a C0VE account to save their progress, or play as a guest.
- **Privacy:** no emails are collected. Passwords are only kept as a one-way scramble. Everyone else only sees usernames, tags and scores.
- **Player data** goes in a Drive folder named `C0VE data`. Don't delete it. The script also keeps the last working copy of the site in there, so C0VE stays up if GitHub can't be reached.
- **Party games:** Puffer Party and BombParty rooms live in the script's short-term memory (up to 6 hours), so there's nothing to set up. Everyone plays under their C0VE username. Puffer Party's rules are in two places, the game page and `Code.gs`; `tools/build_gas.py` stops if they don't match.
- **Limits:** Apps Script runs up to 30 requests at the same moment. C0VE groups requests together and retries when it's busy.
