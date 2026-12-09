# C0VE with COVE Accounts

Original browser games, with sign-in accounts so players keep their level, stickers and best scores on any Chromebook, and a Wall of Fame that ranks every player.

**Already set up from an earlier version?** Upload every file again (the new `sw.js` too) and delete `style.html` from the repository if it's still there. Then paste the new `firestore.rules` into Firestore → Rules → Publish, so icon kits and game saves go to accounts. Until you do, everything else still saves, and each player's icon kit and game saves stay on their Chromebook.

## What's in here

| File | What it does |
| --- | --- |
| `index.html` | The game hub: sign-in screen and the Games, Online, Profile, Shop and About tabs |
| `wall.css`, `wall.js` | The look, the two colorways and sound |
| `music/cove-theme.ogg` | The C0VE theme. It loops on the hub while Sound is on and pauses during games |
| `account.js` | COVE Accounts: sign up, sign in, stay signed in, sign-in log, Wall of Fame boards |
| `sw.js` | Offline support: the site and Krillion still open when the Wi-Fi drops |
| `firebase-config.js` | Paste your Firebase config here |
| `firestore.rules` | Security rules to paste into Firebase |
| `games/krillion/` | Krillion. `index.html` loads the newest version from Krillion's GitHub repo; `game/` is the backup copy |
| `games/hold-the-lagoon/` | Hold the Lagoon (tower defense). Saves under `lagoon2.` in the browser's storage, which C0VE syncs to accounts |

## Setup (about 20 minutes, free)

1. **GitHub Pages.** Make a public repository named `cove`. Upload everything in this folder (not the zip itself). Go to Settings → Pages → Build and deployment → Source: **Deploy from a branch**, pick `main` and `/ (root)`, Save. Your site appears at `https://YOUR-NAME.github.io/cove/` after a minute or two.
2. **Firebase project.** At console.firebase.google.com, add a project (Analytics off is fine). Add a **Web app** (the `</>` icon), then copy the `firebaseConfig` values into `firebase-config.js` and upload it again.
3. **Sign-ins.** Authentication → Get started → Sign-in method → **Email/Password** → Enable → Save. (Players never type an email; usernames are turned into a sign-in address behind the scenes.)
4. **Authorized domain.** Authentication → Settings → Authorized domains → Add domain → `YOUR-NAME.github.io`.
5. **Database.** Firestore Database → Create database → production mode → any US location. Then Rules → paste everything from `firestore.rules` → Publish.
6. **Make yourself an admin** (lets you edit the news pop-ups): create your own COVE Account on the site, then in Authentication → Users copy your **User UID**. In Firestore → Start collection `site` → document ID `admins` → field `uids`, type **array**, add your UID as a string → Save.
7. **Test.** Open the site, create an account, reload (you stay signed in), then sign in on another device.

## Online tab

Leaderboards and news on the left, Play multiplayer and pods in the middle, and the players list on the right (tap a name to see that player's card). Multiplayer, pods, friends and online status are placeholders for now.

- **News:** the two news pop-ups you edit with **Edit news** show up as pinned flyers. For the rest, edit the `POSTS` list near the bottom of `index.html` (newest first).
- **Players:** each row shows the player's best world placement next to that game's icon (Krillion for now), or their level if they haven't placed.
- **Leaderboards** rank Krillion dives, plus XP:

| Board | What ranks you |
| --- | --- |
| Today's Daily | Your Krillion Daily Dive. Everyone gets the same prompts, and you get one placement a day. |
| This week | Your deepest Krillion dive since Monday (weeks reset Sunday 7 PM Eastern). |
| All time | Your deepest Krillion dive ever. |
| XP | Your XP from every game. |

## Krillion's repo

Krillion lives in its own repo: [nathan-vincent-dev/krillion-answers](https://github.com/nathan-vincent-dev/krillion-answers). When a player opens it, `games/krillion/index.html` downloads the game from that repo through [jsDelivr](https://www.jsdelivr.com), a free CDN for GitHub files, and runs it on C0VE's own site. Because it runs on C0VE's site, its saves still follow the player's account and finished dives still count on the leaderboards.

- **Updates:** push to the repo's `main` branch and C0VE picks it up. jsDelivr can keep the old files for up to about 12 hours. To show a change right away, paste the link of each changed file into [jsDelivr's purge tool](https://www.jsdelivr.com/tools/purge). A file's link is `https://cdn.jsdelivr.net/gh/nathan-vincent-dev/krillion-answers@main/Krillion%20Daily%20Dive%20(4)/` followed by its path, like `js/data/pack7.js`.
- **Backup copy:** if the repo can't be reached (blocked, slow for 8 seconds, or offline), C0VE plays the copy in `games/krillion/game/`. Copy the repo's game folder over it whenever the game changes. That matters for fair Daily Dives: players on the backup copy get prompts from the backup's list, so an old backup can hand them a different Daily Dive than everyone else.
- **Renamed the repo or the folder?** Change `REMOTE` at the top of the script in `games/krillion/index.html`. Until then Krillion keeps working from the backup copy, it just stops updating.
- **What C0VE needs from the game:** saves in the browser's storage under `krillion.v2`, the `record(h, d, p, kc)` function that runs when a dive ends, and the `S` object with `mode` and `dno`. The loader wraps `record` to send the result to the hub. If the game ever sends `cove:result` itself, the loader notices and stays out of the way, so a dive never counts twice.
- **Adding more games the same way:** a game in a repo on the same GitHub account as C0VE (with GitHub Pages turned on) can load directly by its link. A game in someone else's repo needs a loader like this one, or its saves and scores won't reach C0VE.

## Game saves

Games save the normal way, in the browser's storage. C0VE learns which storage keys each game uses, copies them into the player's account while they play and when they close the game, and puts that player's copy back before the game opens. So two players sharing a Chromebook never share a save, and a signed-in player's saves follow them to any Chromebook. Guests keep saves on that Chromebook, and a guest who makes an account keeps them. Each game's save is one Firestore doc (`users/{uid}/saves/{game}`, up to about 700 KB), written at most once a minute while playing plus once on close.


**Adding a game:** put it in `games/<name>/`, add it to `GAMES` at the top of the script in `index.html` (`src`, `shot`, and `saves` with its storage keys if you know them; C0VE also learns keys on its own), and add its files to `CORE` in `sw.js` if it should work offline. To give XP, the game sends `parent.postMessage({type:'cove:result', score, max}, '/')` when a run ends; `unit` in its `GAMES` entry names what the score counts (Hold the Lagoon uses `tides`). Storage keys that start with `cove`, `lagoon-` or `firebase` belong to the hub, so a game shouldn't use them.
## Profile tab

Your nickname, title, stats and best 5 games; a friends wall (coming soon); notifications for stickers, level-ups and placements (kept on each Chromebook); and the icon kit: a set of 4 icons, one picked as your icon, with two colors for the whole kit. Settings, account and the sticker book sit below.

Every player sees their placement (#14 of 212), their top % when they're in the top half, the player just ahead of them and just behind them, and a chart of where everyone's scores fall. The player card shows their all-time rank, and the player card window shows their stats with a top % next to each one. Finishing a dive pops up the new placement.

Only signed-in players go on the wall. Guests can look at it.

**Moderation.** Tags show up publicly, so the worst words are blocked when a tag is saved. Admins (the uids in `site/admins`) see a Remove button next to every player on the wall. Remove takes that player off the boards and adds their uid to `site/bans`, so they can't post again. To let them back, delete their uid from the `uids` list in Firestore → `site` → `bans`.

## Good to know

- **Free limits:** the free Firestore tier allows 50,000 reads and 20,000 writes a day. The site batches saves so a class of 30 stays well inside that. Opening a leaderboard costs about 25 reads and the players list about 50; each is saved for a minute and only loads when someone scrolls to it on the Online tab. Tapping a player costs a few more. That leaves room for roughly 1,500 board views a day on top of normal play.
- **Forgot password:** there's no email, so there's no reset. You can delete the account in Authentication → Users and they can make a new one.
- **Privacy:** usernames only, no emails or real names. Each player can only read their own profile and sign-in log. The Wall of Fame shows everyone each player's tag, icon, title and scores (a new account's tag starts as its username until the player picks one). You, as the owner, can see everything in the Firebase console.
- **Fair play:** the security rules refuse scores that break the game's limits (deeper than 7,000 m, best going down, run counts jumping, more than one run every 20 seconds, redoing a Daily Dive, writing someone else's entry, XP jumping more than 2,000 at once). Scores still come from the player's browser, though, so someone who knows the developer tools could post a fake score inside those limits. If that happens, use Remove. Checking every dive on a server needs Firebase's paid plan (Cloud Functions).
- **Offline:** after one visit with Wi-Fi, the site and Krillion (the backup copy) open even with no connection. Progress made offline saves on that Chromebook, and finished runs go up on the Wall of Fame the next time the player is online and signed in.
