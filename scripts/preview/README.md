# Synthetic component preview

This preview mounts the actual screens (Home, Activity, Crew, You, and the front page for visitors), the navigation and every window against in-memory fixtures. It never imports `App.js` or Firebase. No credentials are required, and fixture callbacks never create real workouts, comments, or reactions.

From the repository root:

```sh
npm ci
node scripts/preview/build.cjs
node scripts/preview/server.cjs
```

Open `http://127.0.0.1:3117`. The server binds only to loopback and accepts GET/HEAD. Rebuild the fixture after source changes. Output goes to ignored `artifacts/preview/`.

The bar at the top switches between what a member and a visitor sees. `node scripts/preview/build.cjs --page` makes a small build in ignored `artifacts/preview-page/` that works at any address, for showing the design to someone who can't open this machine. It brings the options `crew=big&admin=1` along itself.

Direct screen links accept `?tab=home`, `?tab=feed`, `?tab=leaderboard` and `?tab=more`. The checks assert that Home starts with the shared journey and that the first whole story in Activity, the boat in Crew and the blade in You appear above the navigation without scrolling at 390×844 and 320×740. Screenshots are saved beside the result.

With Playwright available, run `node scripts/preview/check.cjs` (about 20 seconds) for keyboard, filter, chart, record, badge, local-save, empty/loading/guest, small-window, motion, and zoom checks. Add the names of parts to run only those, for example `check.cjs crew you`. Set `PLAYWRIGHT_MODULE` to an existing package path if needed; `CHROME_PATH` optionally selects a local Chrome executable. Browser requests are restricted to the loopback preview and Google Fonts. Results go to `artifacts/preview-checks/`. Simulated failures validate callback rejection behavior; production callbacks may instead report provider failures through existing global toasts.

Query options: `?crew=big` (thirteen invented people on a frozen Sunday morning, best for looking at the design; signing in and out, approving and logging rows, arriving in a port and drawing an avatar work as in the app), `?light=1`, `?day=1-1` (the colours of a holiday, as month-day; without it the preview plays on an ordinary day), `?empty=1`, `?guest=1`, `?admin=1`, `?loading=1`, `?mixed=1`, `?stale=1`, `?meters=1200000` (another total for the boat), `?view=alltime` (or `streak`, `achievements`, `records`, for Crew), and `?open=settings` for any window by the names listed in `windows.jsx`. `slide=3` picks a page of `open=recap` and `open=year`, and `stay=1` keeps `open=saved` from moving on. Combine options with `&`. Stale mode inflates stored profile counters while preserving the real derived row totals, allowing profile/map consistency checks. The preview has synthetic members and relative dates, so it stays useful without live account data. History/settings actions report a local action; the member profile is the actual dialog. Upload review uses a generated monitor fixture and does not call an AI service.

The real application's authentication, Firestore subscriptions, image extraction, and server-side persistence still require their separate integration checks. Do not substitute this fixture for those checks or open the production app just to create screenshot data.
