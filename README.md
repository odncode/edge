# Edge

Personal trading-interview trainer (PWA). One button decides what's next: a lesson, a set, or the puzzle of the day.

Five modes, unlocked as you go:
- **Quick-fire** (♠): 10 probability cards: counting, complements, expected value, independence, combinations, linearity, conditional probability, max & min, waiting times, Bayes.
- **Ranges** (♦): 90%, 95% and 50% confidence ranges on real-world numbers.
- **Betting** (♣): spotting good, fair and bad bets, then sizing them (Kelly).
- **Trading** (♥): making markets. Desk games with an informed trader, and interview-style cards.
- **Puzzle** (★): one puzzle a day, with a plan step, hints, a worked solution and a follow-up question.

The **JS ready** bar weights Trading and Puzzles 25% each, Quick-fire 20%, Betting and Ranges 15% each. A mode fades if you leave it unplayed for more than 10 days. Stats shows what full marks means for each mode.

Content follows Zhou's *A Practical Guide to Quantitative Finance Interviews*, Crack's *Heard on the Street* and the Jane Street *Probability and Markets* guide, in original wording. Source notes are kept as comments in the code.

## Files
| File | What it is |
|---|---|
| `index.html` | Layout and styles |
| `app.js` | Screens and input |
| `engine.js` | Questions, lessons, scheduling, scoring, readiness |
| `ranges.js` | Range facts |
| `puzzles.js` | Puzzle bank (197 puzzles) |
| `sw.js` | Offline support |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | Install details and icons |

## Put it on GitHub Pages
1. On github.com, create a **new repository** called `edge`. Keep it separate from `mental-math`.
2. Choose **Add file → Upload files**. Drag in every file from this folder (not the folder itself), then **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, set *Source* to **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
4. Wait a minute or two, then open `https://<your-username>.github.io/edge/` in **Safari** on your iPhone.
5. Tap **Share → Add to Home Screen**. If Safari asks, choose to open it as a web app.

## Updating later
Upload the changed files over the old ones, and make sure `sw.js` has a new `VERSION` (the files I send already do). The installed app picks up the update the next time it's opened online, sometimes on the launch after that. Your progress stays on the phone and survives updates.

## Living next to the maths app
Both apps sit at `<your-username>.github.io`, so a browser can treat them as one website. They keep separate saved data, and each now only clears its own offline copy. Install the small maths-app update sent with this so it plays nicely too.

## Backups
**Backup** on the home screen → **Save file**. Restoring merges with what's already there, so doing it twice is safe. Make a backup now and then: if you delete the home-screen app, iOS can delete its data with it.

## If something looks wrong
Damaged saved settings are cleaned automatically when the app opens, and your sets are kept. If the browser won't let Edge save (some private modes), it tells you, and you can still play.
