# Row Crew: a clear crew

Version 5.0.0. It replaces the look described in `premium-crew-design.md` and `claude-redesign.md`, because the crew and
the activity feed weren't clear enough. How rows are counted, stored and approved is unchanged.

## What each screen answers

| Tab | The question | What comes first |
| --- | --- | --- |
| Home | Where's the boat? | the distance rowed together, and the next port |
| Activity | What happened? | stories, week by week |
| Crew | Who's in it? | this week's boat, with everyone who has rowed |
| You | How am I doing? | your rank, totals and logbook |
| Front page (signed out) | What is this? | one sentence, the boat, how it works |

Anything that doesn't help answer the question of its screen is folded away or lives on another one.

## The two ideas

**One boat.** It's drawn from above, with one seat for each person who has rowed this week. It's the only bold drawing
on a page, and cedar is only ever the boat. A free seat is an invitation to the reader.

**A blade for everyone.** Rowing clubs paint their oar blades to tell crews apart from the far bank. `crewColor.js`
gives every member one of 8 paints in one of 4 patterns, in the order they joined: the first 32 members never share
one, a new member changes nobody's, and nothing is stored. The blade sits beside the name on every screen (`CrewAvatar`).

## Words

- Activity is written in sentences: "Sam rowed 5,526 m". Badges, ranks and records sit under the row that earned
  them. On a different day they are a story of their own, and so is a new port.
- Sentence case, no labels in capitals, no arrows on links. Buttons say what happens: "Log a row", "Open the map".
- Distances (`utils/distance.js`) carry their unit. What was rowed is never rounded up, and what is left is never
  rounded down, so the boat can't be "at 1,000 km" while the port at 1,000 km is still ahead.

## Colours

| Name | Dark | Light | Used for |
| --- | --- | --- | --- |
| Deep water | `#0B2530` | `#EAF1F1` | the page |
| Raised | `#11333F` | white | cards, windows, fields |
| Chalk or ink | `#F2F5F1` | `#0C2731` | text and the main button |
| Mist | `#A9BFC4` | `#45616A` | secondary text |
| Cedar | `#D9915A` | `#B56C36` | the boat, nothing else |
| Gold | `#F2C14E` | `#94690B` | badges, ranks, rows waiting for approval |
| Mint | `#6FD8AE` | `#17734F` | "Photo verified" |

On a holiday the colours of that day go on top of the dark theme, also for people who use the light one, because holidays
don't change the text colours (`utils/applyTheme.js`).

One typeface, Archivo: wide and heavy for headlines, condensed for big numbers, normal for everything else.

## Where things are

- `src/styles/rowcrew-design.css` loads last and holds what screens share: buttons (`rc-btn`), links (`rc-link`), tabs,
  section heads, fields. Styles of one component sit beside it. New classes start with `rc-`.
- `utils/crewFeed.js` builds the stories, weeks and port arrivals. Its `getCountedRows` is the one list of rows that
  count, once each, for every total outside the leaderboard.
- `utils/useDialog.js` is the keyboard side of a window: focus moves in, Tab stays inside, Escape closes, focus goes back.
- `utils/followLists.js` lets the app open once the members and the rows are both here, so it never shows a total that is
  still zero. Until then `LoadingScreen` shows the mark, and after ten seconds it says that the rows couldn't be loaded.
  `public/index.html` draws the same picture and holds its styles.
- `utils/rowWindows.js` puts the windows after a row in order: the count, a record, a new port, the card to share.
  `utils/cheer.js` has the confetti.
- `StorySlides` turns pages for the month recap and the year. `CrewCard` is the picture people share. html2canvas draws
  it again and can't read `color-mix()`, `object-fit` or condensed type, so that card keeps to plain hex colours.
- `CrewMap` and the badge artwork come from the earlier design and kept their function.

## Checks

`scripts/preview/check.cjs` clicks through the made-up crew at 390×844 and 320×740: what must be visible without
scrolling, keyboard and focus, wrong counters in profiles, every window on a small phone, reduced motion, 200% zoom.
