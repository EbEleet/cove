# C0VE repo notes

- Live site = Google Apps Script web app that pulls files from this repo's `main` branch (raw.githubusercontent.com), caches them 10 min, keeps last-good copies in the owner's Drive.
- Source of truth for the hub is `web/` (`index.html`, `wall.css`, `wall.js`). After editing them, run `python3 tools/build_gas.py` to regenerate `apps-script/site/index.cove`, and commit both.
- `web/games/hold-the-lagoon/index.html` and `web/music/cove-theme.ogg` are served directly by the script (no build step). Krillion is assembled by the script from nathan-vincent-dev/krillion-answers; `apps-script/site/krillion.cove` is its backup (rebuilt from `web/games/krillion/game/` by the build script).
- `apps-script/Code.gs` is pasted into Apps Script by the owner by hand. If it changes, tell the owner to paste it and deploy a new version.
- A new game: add it to `web/games/<name>/`, to `GAMES` in `web/index.html` (with `saves` keys and `unit` if it reports results), to `FILES` and `GAME_FILES` in `Code.gs`, and rebuild.
- Party games reach their rooms through `parent.COVE_PARTY` (the `party` function in `Code.gs`). BombParty (`bp`), Chess (`ch`) and WorldGuessr (`wg`) are host-run: the host's browser sends the match with `st`, others send moves with `act`. Puffer Party (`pp`) is run by the script. Puffer Party's rules (the `PPE` block) must be identical in `web/games/puffer-party/index.html` and `Code.gs`; the build checks.
- Storage keys starting with `cove`, `lagoon-` or `firebase` belong to the hub; games must not use them.
- Site text is plain English. Never put real names or emails in the repo; it is public.
- A game can define `window.coveBusy()` that returns a question (or nothing); C0VE asks it before closing or restarting the game. Puffer Party, BombParty and Chess use it during a match.
- Admins are the uids in the script property `admins` (the first account made, plus anyone an admin adds in Profile > Admins). Boards and player lists mark them with `adm`. Nicknames and new usernames that look official (admin, c0ve, mod, staff, owner, official) are kept for admins; `reservedTag_` in Code.gs and `reservedTag` in the hub must stay in step.
- Game boards keep each player's best value up to 7,000; a game that scores higher needs an entry in `BOARD_CAP` (Code.gs) and `BCAP` (hub). A new board also goes in `CHAMPS` in the hub (with the line telling players how to get on it).
- WorldGuessr is one file, `web/games/worldguessr/index.html` (the upload's index.html, styles.css and js/*.js joined; edit it directly). Its duels run through `wg` rooms (2 players, host-run); locations load in the browser from codergautam/worldguessr (GitHub, with jsDelivr as the backup) and only the host needs them.
- Player icons are cubes (`CUBE` in the hub; the first 9 are free). The `av` a player sends to the boards packs icon, kit colors, glow and card frame (`avCode`/`avDec` in the hub); `card_` in Code.gs caps it at 4194303, so both must change together. Keep new icons at the end of `CUBE` and new colors at the end of `KC` so old values still read right.
- Shop: items and prices are `CATALOG` in the hub. Coins = XP − `PR.spent`; bought items are in `PR.own`.
