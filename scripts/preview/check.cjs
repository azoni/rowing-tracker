// Clicks through the preview the way a member would, finding things by the names a screen reader gives. Start server.cjs first.
// PLAYWRIGHT_MODULE: an existing Playwright package, when none is installed here. CHROME_PATH: a local Chrome to use.
// The parts don't depend on each other and run three at a time. Name some to run only those: check.cjs crew you
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const output = path.resolve(__dirname, '../../artifacts/preview-checks');
const PHONES = [{ width: 390, height: 844 }, { width: 320, height: 740 }];
const TABS = ['Home', 'Activity', 'Crew', 'You'];
const KUDOS = '👏';
const plain = text => text.replace(/\s+/g, ' ').trim();

const parts = {
  async 'first screens'({ page, open, tab, shot, box }) {
    // The untouched first screens: nothing is scrolled, opened or changed to make the content fit.
    for (const size of PHONES) {
      await page.setViewportSize(size);
      await open('');
      const above = async (name, selector) => {
        const [nav, item] = [await box('.crew-nav'), await box(selector)];
        assert(item.width > 0 && item.height > 0 && item.top >= 0 && item.bottom <= nav.top && item.left >= 0 && item.right <= size.width,
          `${name} must be fully above the navigation at ${size.width}px: ${JSON.stringify({ item, nav })}`);
      };
      assert(await page.locator('.rc-home > :first-child').evaluate(node => node.matches('.rc-journey')), 'Home starts with the shared journey');
      await above('What the crew has rowed', '.rc-journey h2');
      await above('The way to the next port', '.rc-leg');
      await above('The door to the map', '.rc-journey-foot');
      await shot(`home-${size.width}x${size.height}`);
      await tab('Activity');
      await above('The first whole story', '.rc-story');
      await shot(`activity-${size.width}x${size.height}`);
      await tab('Crew');
      await above('This week’s goal', '.rc-goal h3');
      await above('Who is in the boat', '.rc-roster h3');
      await shot(`crew-${size.width}x${size.height}`);
      await tab('You');
      await above('Your own blade', '.rc-you-blade');
      await shot(`you-${size.width}x${size.height}`);
    }
  },

  async keyboard({ page, open, focused, dialog }) {
    await open('');
    // The preview's own bar comes first. Behind it the app starts, with the skip link.
    await page.getByRole('button', { name: 'Visitor view' }).focus();
    await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'crew-main');
    const bell = page.getByRole('button', { name: 'Notifications', exact: true });
    await bell.click(); await page.keyboard.press('Escape');
    assert.equal(await bell.getAttribute('aria-expanded'), 'false');
    await focused(bell);
    for (const [button, name] of [['Open the map', 'A world to row.'], ['Your logbook', 'Your logbook'], ['Log a row', 'Log your row']]) {
      const opener = page.getByRole('main').getByRole('button', { name: button, exact: true });
      await opener.click(); await dialog(name).waitFor();
      await page.keyboard.press('Escape'); await dialog(name).waitFor({ state: 'hidden' });
      await focused(opener);
    }
  },

  async activity({ page, open, tab, qa, focused }) {
    await open('?tab=feed');
    const stories = page.getByRole('article');
    await page.getByRole('button', { name: 'Search activity' }).click();
    const search = page.getByRole('searchbox', { name: 'Find a rower, group, or challenge' });
    await focused(search);
    await search.fill('Sam'); assert.equal(await stories.count(), 2);
    await search.fill('Nobody with this name');
    await page.getByRole('heading', { name: 'Nothing found for “Nobody with this name”' }).waitFor();
    await page.getByRole('button', { name: 'Show everything' }).click();
    assert.equal(await stories.count(), 7);
    await page.getByRole('button', { name: 'Milestones', exact: true }).click();
    assert.match(plain(await stories.allTextContents().then(texts => texts.join(' '))), /Jordan Lee earned Tour Finisher/);
    await page.getByRole('button', { name: 'Everything', exact: true }).click();

    const profile = stories.first().getByRole('button', { name: /View .* profile/ });
    await profile.focus(); await page.keyboard.press('Enter');
    const profileWindow = page.locator('.user-profile-modal');
    await profileWindow.waitFor();
    await focused(profileWindow.getByRole('button', { name: 'Close rower profile' }));
    assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden');
    await page.keyboard.press('Escape'); await profileWindow.waitFor({ state: 'hidden' });
    await focused(profile);
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden');

    // Your own row: others can cheer it, you can react to it, and comments keep their text when saving fails.
    const own = stories.first();
    const picker = own.getByRole('button', { name: 'Add a reaction' });
    await picker.click(); await page.keyboard.press('Escape'); await focused(picker);
    await picker.click(); await own.getByRole('button', { name: 'React with 🔥' }).click();
    await own.getByRole('button', { name: '🔥: 1 reaction', exact: true }).waitFor();
    const comments = own.getByRole('button', { name: /Show comments/ });
    await comments.click();
    const comment = own.getByRole('textbox', { name: 'Add a comment' });
    await comment.fill('Great rhythm, crew.');
    await qa('holdWrites');
    await own.getByRole('button', { name: 'Post comment', exact: true }).click();
    assert(await own.getByRole('button', { name: 'Posting comment' }).isDisabled());
    await qa('releaseWrites');
    await own.getByText('Alex Great rhythm, crew.', { exact: true }).waitFor();
    assert.equal(await comment.inputValue(), '');
    await comment.fill('Keep this draft.');
    await qa('holdWrites');
    await own.getByRole('button', { name: 'Post comment', exact: true }).click();
    await qa('failWrites');
    await own.getByRole('alert').waitFor(); assert.equal(await comment.inputValue(), 'Keep this draft.');

    await page.getByRole('button', { name: /Show older activity/ }).click();
    assert.equal(await page.getByRole('button', { name: /Show older activity/ }).count(), 0);
    assert.equal(await page.getByRole('region', { name: /Last week|week|Week/ }).count() > 1, true, 'Older stories come in their own weeks');
    await tab('Home');
  },

  async crew({ page, open, qa, focused }) {
    await open('?tab=leaderboard');
    assert.equal(plain(await page.locator('.rc-goal h3').textContent()), '19.2 km of 3 km this week');
    assert.equal(await page.getByRole('region', { name: 'In the boat' }).getByRole('listitem').count(), 3);
    const goal = page.locator('.rc-goal summary');
    await goal.focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('.rc-goal details').evaluate(node => node.open), true);
    await focused(goal);

    const before = (await qa('snapshot')).reactions;
    const cheer = page.getByRole('button', { name: /^Give kudos to/ });
    await cheer.click();
    const undo = page.getByRole('button', { name: /^Remove kudos from/ });
    await undo.waitFor();
    const { reactions, entries } = await qa('snapshot');
    const added = reactions.filter(reaction => !before.some(previous => previous.id === reaction.id));
    assert.deepEqual(added.map(reaction => reaction.emoji), [KUDOS]);
    assert(entries.some(entry => entry.id === added[0].targetId), 'Kudos belong to a real row');
    await undo.click(); await cheer.waitFor();
    assert.equal((await qa('snapshot')).reactions.length, before.length);

    const view = name => page.getByRole('group', { name: 'Crew view' }).getByRole('button', { name, exact: true }).click();
    const places = page.locator('.rc-places > li');
    await view('All time');
    const search = page.getByRole('searchbox', { name: 'Find a rower' });
    await search.fill('Jordan'); assert.equal(await places.count(), 1);
    assert.equal(await places.first().getAttribute('value'), '3', 'A found rower keeps their real place');
    await search.fill('');
    for (const name of ['Streaks', 'Badges', 'Records']) { await view(name); assert(await places.count() > 0, `${name} lists somebody`); }
    const setup = page.getByRole('combobox', { name: 'Machine and kind of row' });
    await setup.selectOption(await setup.locator('option').evaluateAll(nodes => nodes.find(node => node.textContent.includes('Hydrow')).value));
    assert.equal(await places.count(), 1);
    assert.match(await places.first().textContent(), /Jordan Lee/);
  },

  async 'stale counters'({ page, open, qa, focused, dialog, shot }) {
    // Counters stored in a profile can be wrong. Profile and map must show what the rows add up to.
    await open('?stale=1&tab=leaderboard');
    const state = await qa('snapshot');
    assert.equal(state.users['crew-3'].totalMeters, 999999);
    assert.equal(state.metricUsers['crew-3'].totalMeters, 5000);
    assert.equal(state.totalMeters, 28250);
    const opener = page.getByRole('button', { name: /^View Jordan Lee profile, 5\skm in 2 rows/ });
    await opener.click();
    const profile = dialog('Jordan Lee');
    await profile.waitFor();
    assert.deepEqual((await profile.locator('.profile-stat-value').allTextContents()).slice(0, 2).map(plain), ['5 km', '2']);
    assert.match(await profile.locator('.profile-modal-rank').textContent(), /Deckhand/);
    assert.match(await profile.locator('.profile-secondary-stats').textContent(), /Rowing since/);
    assert.doesNotMatch(await profile.textContent(), /999,999|999999|1,000\skm/);
    const remaining = profile.locator('.profile-badges-remaining summary');
    await page.keyboard.press('Shift+Tab'); await focused(remaining);
    await page.keyboard.press('Tab'); await focused(profile.getByRole('button', { name: 'Close rower profile' }));
    await shot('profile-390', profile);
    await page.keyboard.press('Escape'); await profile.waitFor({ state: 'hidden' });
    await focused(opener);

    const mapButton = page.getByRole('button', { name: 'Open crew map', exact: true });
    await mapButton.click();
    await dialog('A world to row.').waitFor();
    assert.equal(plain(await page.locator('.exp-summary strong').first().textContent()), '28.2 km');
    await page.getByRole('button', { name: 'The crew', exact: true }).click();
    const jordan = page.locator('.exp-member').filter({ hasText: 'Jordan Lee' });
    assert.equal(plain(await jordan.locator('.exp-member-distance').textContent()), '5 km17.7%');
    assert.equal(await jordan.locator('.exp-member-info small').textContent(), 'Deckhand');
    assert.equal(await page.locator('.exp-member').count(), 3);
    await page.keyboard.press('Escape'); await focused(mapButton);
  },

  async you({ page, open, focused, dialog, shot }) {
    await open('?tab=more');
    for (const [button, name] of [['Edit profile', 'Profile and settings'], ['Whole logbook', 'Your logbook'], ['Ranks and next level', 'Ranks'], ['What’s new', 'What’s new'],
      [/^Your \d{4} in rowing$/, /in rowing$/]]) {
      const opener = page.getByRole('main').getByRole('button', { name: button, exact: true });
      await opener.click(); await dialog(name).waitFor();
      await page.keyboard.press('Escape'); await dialog(name).waitFor({ state: 'hidden' });
      await focused(opener);
    }
    await page.getByRole('button', { name: '12 weeks', exact: true }).click();
    const weeks = page.locator('.analytics-week');
    assert.equal(await weeks.count(), 12);
    await weeks.first().click();
    assert.equal(await weeks.first().getAttribute('aria-pressed'), 'true');
    await page.getByText('View weekly numbers', { exact: true }).click();
    assert.equal(await page.locator('.analytics-volume tbody tr').count(), 12);
    const history = page.locator('.analytics-pace-history');
    assert.equal(await history.locator('.analytics-pace-dot').count(), 2);
    assert.match(await page.locator('.analytics-pace-plot').getAttribute('aria-label'), /First 2:15\.0, latest 2:07\.5 per 500 meters/);
    assert.match(await page.locator('.analytics-pace-change').textContent(), /7\.5 sec \/ 500m quicker/);
    assert(await history.locator('polyline').evaluate(node => node.getAttribute('points').split(/[ ,]+/).map(Number).every(Number.isFinite)));
    await page.getByText('View benchmark rows', { exact: true }).click();
    const rows = page.locator('.analytics-benchmark tbody tr');
    assert.equal(await rows.count(), 2);
    assert.match(await rows.first().textContent(), /9:002:15\.0/);
    assert.match(await rows.last().textContent(), /8:302:07\.5/);
    await shot('pace-history-390', page.locator('.analytics-benchmark'));

    await page.getByRole('button', { name: 'All badges', exact: true }).click();
    await page.getByRole('searchbox', { name: 'Find a badge' }).fill('No such badge');
    await page.getByText('No badges match these filters. Try another name or category.').waitFor();
    await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
    const badge = page.locator('.progress-badge-card').first();
    await badge.click(); await page.getByRole('dialog').waitFor(); await page.keyboard.press('Escape');
    await focused(badge);
  },

  async 'log a row'({ page, open, qa, dialog }) {
    await open('');
    const before = (await qa('snapshot')).totalMeters;
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Log a row' }).click();
    const log = dialog('Log your row');
    await log.getByRole('button', { name: 'Manual', exact: true }).click();
    await log.getByLabel('Distance meters', { exact: true }).fill('1000');
    await log.getByRole('button', { name: 'Log 1,000 m', exact: true }).click();
    await log.waitFor({ state: 'hidden' });
    assert.equal((await qa('snapshot')).totalMeters, before + 1000);
    assert.match(plain(await page.getByRole('region', { name: 'Your week' }).textContent()), /8\.2 km in 5 rows on 4 days/);
  },

  async 'empty, guest and loading'({ page, open, tab, qa }) {
    await open('?empty=1&tab=feed');
    await page.getByRole('heading', { name: 'Nothing has happened yet' }).waitFor();
    await open('?guest=1');
    await page.getByRole('heading', { level: 2 }).first().waitFor();
    assert.doesNotMatch(await page.getByRole('main').textContent(), /Alex|Sam Rivera|Jordan/, 'The front page names nobody');
    assert.equal(await page.getByRole('button', { name: 'Log a row' }).count(), 0);
    await tab('Activity');
    assert.equal(await page.getByRole('button', { name: /Add a reaction|Kudos/ }).count(), 0);
    await tab('Badges'); await page.getByRole('button', { name: 'Sign in to track your rows' }).waitFor();
    await page.getByRole('button', { name: 'Member view' }).click();
    await page.getByRole('heading', { name: 'Latest from the crew' }).waitFor();
    await open('?loading=1&tab=feed');
    await page.getByText('Fetching the latest from the crew…', { exact: true }).waitFor();
    await qa('setIsLoading', false);
    await page.getByRole('article').first().waitFor();
  },

  async windows({ page, open, dialog }) {
    // Every window fits a small phone, and Escape closes it. Joining, the saved row and the install note have no Escape on purpose.
    await page.setViewportSize(PHONES[1]);
    const names = { settings: 'Profile and settings', avatar: 'Draw your avatar', logbook: 'Your logbook', ranks: 'Ranks', admin: 'Admin', photo: 'Photo of the monitor',
      share: /./, record: 'Your longest row yet', milestone: /./, recap: /in rowing$/, year: /in rowing$/, setup: 'Welcome to Row Crew', saved: null, install: null };
    for (const [name, title] of Object.entries(names)) {
      await open(`?open=${name}&admin=1&stay=1`);
      if (title) await dialog(title).waitFor();
      const wide = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"], [role="dialog"] *, .rc-saved, .rc-install')]
        .filter(node => { const { left, right, width } = node.getBoundingClientRect(); return width > 0 && !node.closest('svg, .rc-sr') && (left < -1 || right > window.innerWidth + 1); })
        .map(node => `${node.tagName} ${node.className}`).slice(0, 4));
      assert.deepEqual(wide, [], `${name} runs off a 320px screen`);
      if (!title || name === 'setup') continue;
      await page.keyboard.press('Escape');
      await dialog(title).waitFor({ state: 'hidden' });
    }
  },

  async 'motion and zoom'({ page, open, tab, settle }) {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await open('');
    assert.equal(await page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').length), 0, 'Reduced motion means none');
    await page.emulateMedia({ reducedMotion: 'no-preference' }); await open('');
    await page.waitForTimeout(2600);
    assert.deepEqual(await page.evaluate(() => document.getAnimations().filter(item => item.playState === 'running').map(item => item.animationName || 'unnamed')), [], 'Movement ends by itself');
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
    for (const name of TABS) {
      await tab(name); await settle();
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${name} runs over at 200% zoom`);
    }
  },
};

async function run(browser, name, blocked) {
  const context = await browser.newContext({ viewport: PHONES[0], reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (['127.0.0.1', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname) || ['data:', 'blob:'].includes(url.protocol)) return route.continue();
    blocked.push(url.origin); return route.abort();
  });
  const settle = () => page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  const help = {
    page, settle,
    open: async query => { await page.goto(`http://127.0.0.1:3117/${query}`, { waitUntil: 'networkidle' }); await settle(); },
    tab: async label => {
      await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: label, exact: true }).click(); await settle();
      assert.equal(await page.evaluate(() => window.scrollY), 0, `${label} starts at the top`);
    },
    qa: (action, ...values) => page.evaluate(([key, args]) => window.__rowcrewQA[key](...args), [action, values]),
    dialog: title => page.getByRole('dialog', { name: title, ...(typeof title === 'string' ? { exact: true } : {}) }),
    focused: async item => assert(await item.evaluate(node => node === document.activeElement), `Focus should be on ${item}`),
    box: selector => page.locator(selector).first().evaluate(node => { const { top, bottom, left, right, width, height } = node.getBoundingClientRect(); return { top, bottom, left, right, width, height }; }),
    shot: (file, item = page) => item.screenshot({ path: path.join(output, `${file}.png`) }),
  };
  const started = Date.now();
  try { await parts[name](help); assert.deepEqual(errors, [], 'The page reported errors'); return { name, seconds: (Date.now() - started) / 1000 }; }
  catch (error) { await help.shot(`failed-${name.replace(/\W+/g, '-')}`).catch(() => {}); return { name, error: error.message }; }
  finally { await context.close(); }
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const wanted = process.argv.slice(2);
  const queue = Object.keys(parts).filter(name => !wanted.length || wanted.includes(name));
  if (!queue.length) throw new Error(`Nothing by that name. There are: ${Object.keys(parts).join(', ')}`);
  const blocked = [];
  const results = [];
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  try {
    await Promise.all([1, 2, 3].map(async () => { while (queue.length) results.push(await run(browser, queue.shift(), blocked)); }));
  } finally { await browser.close(); }
  const failed = results.filter(result => result.error);
  const status = failed.length || blocked.length ? 'failed' : 'passed';
  fs.writeFileSync(path.join(output, 'result.json'), JSON.stringify({ status, results, unexpectedRemoteRequests: blocked }, null, 2));
  results.forEach(({ name, seconds, error }) => console.log(error ? `FAILED  ${name}\n${error}\n` : `passed  ${name} (${seconds.toFixed(1)} s)`));
  if (blocked.length) console.log(`Unexpected requests to: ${[...new Set(blocked)].join(', ')}`);
  if (status === 'failed') process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
