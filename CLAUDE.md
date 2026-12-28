# Row Crew - Development Guide

## Workflow

- **Commit each feature separately** — don't batch multiple features into one commit
- **Don't push until told** — commit locally, only push when the user says to
- **Always run `CI=true npm run build`** before committing — Netlify treats warnings as errors (`no-unused-vars`, `exhaustive-deps`, etc.)
- **Deploy Cloud Functions separately** — `firebase deploy --only functions` after pushing. Netlify auto-deploys the frontend but functions need manual deploy.
- **Deploy Storage rules** — `firebase deploy --only storage` when rules change

## UI development and verification

- Use `scripts/preview/README.md` for the synthetic component preview. It mounts real UI with in-memory members and workouts; do not use production accounts to manufacture screenshots.
- Run `CI=true npm test -- --watchAll=false --runInBand` for changes to eligibility, leaderboards, achievements, or interaction state. Run the CI build before committing as above.
- Read `docs/clear-crew.md` before changing a screen: each tab answers one question. Keep new feature styles beside their components, with class names that start with `rc-`. `src/styles/rowcrew-design.css` loads last and holds shared buttons, links and fields; theme colors stay in `constants/themes.js` and CSS variables.
- Write distances with `utils/distance.js`: rowed meters are never rounded up, remaining meters never down. Windows use `utils/useDialog.js` for focus and Escape. Component tests use `src/testing/screen.js`.
- Dashboard and leaderboard weeks start Monday in the viewer's local timezone. Rolling analytics windows are labeled separately. Preserve explicit units, missing-time coverage, and the text/table alternatives to charts.
- Read-only totals, ranks and newly computed achievements use eligible workout entries. Preserve stored badge unlocks. Do not silently rewrite historical profile counters or badge dates during a visual task.
- The world journey uses `leaderboardStats.globalSummary`, independent of group selection. Member/profile/map display uses `metricUsers`; never write those presentation profiles back to Firestore.
- After a row is saved, `getRowMilestones` combines the exact persisted row with the latest subscription snapshot and deduplicates its ID. Do not replace this with a delayed state closure or cached-counter badge/record checks. New unlock fields merge; rank history uses `arrayUnion`.
- Time deltas require complete time coverage in both comparison windows. Pace history compares exact distances on the same recorded machine and continuous workout type; interval totals are not comparable benchmarks.
- Keep photo-verified records separate by exact distance, known machine and workout type. Row Crew photo verification is not an official race certification.
- Respect reduced motion; keep decorative motion finite. Preserve keyboard focus, small-screen layouts, and light/dark contrast. Research and image provenance are in `docs/design-research.md` and `docs/rowing-image.md`.
- The crew's boat can drift a little. The meaning of a meter cannot. Check the units before calling it a personal best.

## Tech Stack

- **Frontend**: React (CRA), components with their own CSS in `src/components/`, older shared styles in `App.css`
- **State**: All state in `App.js` via `AppContext` provider — no Redux/Zustand
- **Backend**: Firebase (Firestore, Cloud Functions, Storage, Auth)
- **Hosting**: Netlify (auto-deploys from main)
- **AI**: Claude API called from Cloud Functions for photo verification
- **Site ID**: Netlify `7422eeed-310a-47d2-987f-9906a87f1c30`
- **Firebase Project**: `rowing-tracker-c1e5e`

## Key Patterns

- CSS variables defined in `:root` in `App.css`, overridden by themes (`src/constants/themes.js`) and holidays (`src/constants/holidays.js`)
- All constants barrel-exported from `src/constants/index.js`
- Firebase Storage uploads use `uploadBytes` with blob conversion (NOT `uploadString` — that silently fails)
- Admin-only features check `isAdmin` from context
- Test mode: `testMode` state — `'dry'` (no save), `'review'` (save to pending, no stats)
- Temp Cloud Functions for one-off admin tasks: deploy HTTP function with secret key, call via curl, delete after

## Common Gotchas

- **ESLint on CI**: `CI=true` makes all warnings fatal. Always check for unused vars/imports before pushing.
- **Firestore composite indexes**: `where()` + `orderBy()` on different fields needs an index in `firestore.indexes.json`. Deploy with `firebase deploy --only firestore:indexes`.
- **Storage rules**: Require `contentType` to match `image/*` and `auth.uid == userId` in path. Path is `row-images/{userId}/{entryId}.jpg`.
- **Holiday themes**: Auto-activate by date in `getActiveHoliday()`. Dynamic holidays (Easter, Thanksgiving) computed per year.
- **Monthly throwdowns** (participation goals) and **monthly challenges** (competitive top-3) are defined in `src/constants/monthly.js`. Home, the month recap and the admin panel all read them from there.
- **Database rules**: `firebase emulators:exec --only firestore --project demo-rowcrew "node scripts/rules/check.cjs"` tests `firestore.rules` on this machine only. Deploy them with `firebase deploy --only firestore:rules`; Netlify doesn't.
- **Photo check**: `verifyRowEntry` lets the AI copy what the monitor shows, and the code works out what that means (`readDisplay`). The app decides in `src/utils/photoCheck.js`. Keep example readings and past corrections out of the instructions: the AI copies the first, and the second make it doubt what it read right. Test it with `node --test scripts/functions/photo-check.test.cjs`, which sends nothing.
- **Other sites**: after a save the app calls `reportSavedRow`, and `netlify/functions/row-saved.js` tells azoni.ai's activity feed, the tool server and (if the member turned it on) Bench Only. Keys stay in Netlify's settings, never in `src/`. Test it with `node --test scripts/functions/row-saved.test.cjs`, which sends nothing.
