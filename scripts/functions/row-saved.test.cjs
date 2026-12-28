// Tests netlify/functions/row-saved.js on this machine only: `fetch` is replaced, so nothing is sent anywhere.
//   node --test scripts/functions/row-saved.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const { handler } = require('../../netlify/functions/row-saved');

const MINUTE = 60 * 1000;
const ago = ms => new Date(Date.now() - ms).toISOString();
const saved = (userId, fields = {}, age = 1000) => ({
  fields: { userId: { stringValue: userId }, meters: { integerValue: '5000' }, time: { integerValue: '1215' }, calories: { integerValue: '310' }, ...fields },
  createTime: ago(age),
});
const members = {
  'ann.token.x': { localId: 'ann', email: 'ann@example.com', emailVerified: true },
  'ben.token.x': { localId: 'ben', email: 'ben@example.com', emailVerified: false },
  'gone.token.x': { localId: 'ann', email: 'ann@example.com', emailVerified: true, disabled: true },
};
const KEYS = { AGENT_WEBHOOK_SECRET: 'feed-key', MCP_ADMIN_KEY: 'tool-key', CROSS_APP_SYNC_SECRET: 'sync-key' };

// Calls the function with `rows` in the database, and collects what it sends to the other sites.
const call = async ({ token = 'ann.token.x', body = { rowId: 'row1' }, rows = { row1: saved('ann') }, bench = { ok: true, synced: true }, down = [], keys = KEYS, method = 'POST' } = {}) => {
  const sent = { feed: [], tools: [], bench: [] };
  const answer = (status, data) => new Response(JSON.stringify(data), { status });
  const arrived = (name, init, data) => {
    if (down.includes(name)) throw new Error('unreachable');
    sent[name].push({ ...JSON.parse(init.body), ...(init.headers.Authorization && { authorization: init.headers.Authorization }) });
    return answer(200, data);
  };
  const realFetch = global.fetch;
  const realError = console.error;
  const logged = [];
  Object.keys(KEYS).forEach(name => { delete process.env[name]; });
  Object.assign(process.env, keys);
  console.error = (...words) => logged.push(words.join(' '));
  global.fetch = async (address, init = {}) => {
    const url = new URL(address);
    const path = decodeURIComponent(url.pathname);
    if (url.host === 'identitytoolkit.googleapis.com' && path === '/v1/accounts:lookup') {
      if (down.includes('sign-in')) return answer(503, {});
      const member = members[JSON.parse(init.body).idToken];
      return member ? answer(200, { users: [member] }) : answer(400, { error: { message: 'INVALID_ID_TOKEN' } });
    }
    if (url.host === 'firestore.googleapis.com') {
      const row = rows[/\/documents\/entries\/([^/]+)$/.exec(path)?.[1]];
      return row ? answer(200, row) : answer(404, {});
    }
    if (url.host === 'azoni.netlify.app' && path === '/.netlify/functions/log-agent-activity') return arrived('feed', init, { success: true });
    if (url.host === 'azoni-mcp.onrender.com' && path === '/activity/log') return arrived('tools', init, { ok: true });
    if (url.host === 'benchpressonly.com' && path === '/.netlify/functions/log-external-cardio') return arrived('bench', init, bench);
    throw new Error(`unexpected address ${url.host}${path}`);
  };
  try {
    const { statusCode, headers, body: text } = await handler({
      httpMethod: method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: typeof body === 'string' ? body : JSON.stringify(body),
    });
    return { status: statusCode, headers, answer: JSON.parse(text), sent, logged, total: Object.values(sent).flat().length };
  } finally {
    global.fetch = realFetch;
    console.error = realError;
  }
};

test('a saved row goes to the activity feed and the tool server', async () => {
  const { status, sent } = await call();
  assert.equal(status, 200);
  assert.deepEqual(sent.feed, [{ type: 'row_completed', title: 'Rowed 5,000 m', source: 'rowcrew', secret: 'feed-key' }]);
  assert.deepEqual(sent.tools, [{ type: 'row_completed', title: 'Rowed 5,000 m', source: 'rowcrew', authorization: 'Bearer tool-key' }]);
  assert.deepEqual(sent.bench, [], 'Bench Only gets nothing unless the member asked for it');
});

test('a member who asked for it gets the row, as it was saved, in Bench Only', async () => {
  const row = saved('ann');
  const { answer, sent } = await call({ body: { rowId: 'row1', sync: true }, rows: { row1: row } });
  assert.deepEqual(sent.bench, [{ secret: 'sync-key', rowId: 'row1', email: 'ann@example.com', meters: 5000, time: 1215, calories: 310, date: row.createTime }]);
  assert.equal(answer.synced, true);
  assert.deepEqual(sent.feed.map(({ type, title }) => [type, title]), [['row_completed', 'Rowed 5,000 m'], ['cross_app_sync', 'Synced 5,000 m to Bench Only']]);
});

test('nothing in the request changes what is passed on', async () => {
  const { sent } = await call({ body: { rowId: 'row1', sync: true, record: true, meters: 50000, time: 1, title: 'Hello', email: 'ben@example.com', userId: 'ben', type: 'blog_published' } });
  assert.equal(sent.bench[0].email, 'ann@example.com');
  assert.equal(sent.bench[0].meters, 5000);
  assert.deepEqual(sent.feed.map(({ type, title }) => [type, title]).sort(), [['cross_app_sync', 'Synced 5,000 m to Bench Only'], ['distance_record', 'Distance record over 5,000 m'], ['row_completed', 'Rowed 5,000 m']]);
  assert.doesNotMatch(JSON.stringify(sent), /Hello|50000|ben@|blog/);
});

test('only true means yes', async () => {
  const { sent } = await call({ body: { rowId: 'row1', sync: 'false', record: 1 } });
  assert.deepEqual([sent.bench.length, sent.feed.length], [0, 1]);
});

test('without a valid sign-in nothing happens', async () => {
  for (const token of [null, 'someone.else.x', 'gone.token.x', 'two words', '']) {
    const { status, total } = await call({ token, body: { rowId: 'row1', sync: true } });
    assert.deepEqual([status, total], [401, 0], String(token));
  }
});

test('a member can only report their own new rows', async () => {
  const rows = { theirs: saved('ben'), old: saved('ann', {}, 20 * MINUTE), recent: saved('ann', {}, 10 * MINUTE), odd: saved('ann', { meters: { stringValue: '5000' } }), undated: { ...saved('ann'), createTime: undefined } };
  for (const [rowId, status, count] of [['theirs', 404, 0], ['missing', 404, 0], ['odd', 404, 0], ['old', 409, 0], ['undated', 409, 0], ['recent', 200, 2]]) {
    const result = await call({ body: { rowId }, rows });
    assert.deepEqual([result.status, result.total], [status, count], rowId);
  }
});

test('requests that make no sense are refused', async () => {
  for (const body of ['', 'null', '[]', '{"rowId":', {}, { rowId: 7 }, { rowId: '' }, { rowId: '../users/ann' }, { rowId: 'row1?key=1' }, { rowId: 'a'.repeat(300) }, { rowId: ['row1'] }]) {
    const { status, total } = await call({ body });
    assert.deepEqual([status, total], [400, 0], JSON.stringify(body));
  }
  for (const method of ['GET', 'OPTIONS', 'DELETE']) assert.equal((await call({ method })).status, 405);
  assert.deepEqual(Object.keys((await call()).headers), ['Content-Type'], 'other web pages may not call it');
});

test('details of a row that make no sense are left out', async () => {
  const { sent } = await call({ body: { rowId: 'row1', sync: true }, rows: { row1: saved('ann', { meters: { doubleValue: 5000.9 }, time: { stringValue: 'fast' }, calories: { integerValue: '-5' } }) } });
  assert.deepEqual([sent.bench[0].meters, sent.bench[0].time, sent.bench[0].calories], [5000, null, null]);
  assert.equal(sent.feed[0].title, 'Rowed 5,000 m');
  const none = await call({ body: { rowId: 'row1', sync: true }, rows: { row1: saved('ann', { time: { nullValue: null }, calories: undefined }) } });
  assert.deepEqual([none.sent.bench[0].time, none.sent.bench[0].calories], [null, null]);
});

test('an address that was never confirmed is not used for Bench Only', async () => {
  const { status, answer, sent } = await call({ token: 'ben.token.x', body: { rowId: 'row1', sync: true }, rows: { row1: saved('ben') } });
  assert.deepEqual([status, answer.synced, sent.bench.length, sent.feed.length], [200, false, 0, 1]);
});

test('one site being down does not stop the others', async () => {
  const noFeed = await call({ body: { rowId: 'row1', sync: true }, down: ['feed', 'tools'] });
  assert.deepEqual([noFeed.status, noFeed.answer.synced, noFeed.sent.bench.length], [200, true, 1]);
  const noBench = await call({ body: { rowId: 'row1', sync: true }, down: ['bench'] });
  assert.deepEqual([noBench.status, noBench.answer.synced, noBench.sent.feed.length], [200, false, 1]);
  assert.match(noBench.logged.join('\n'), /Bench Only/);
  const refused = await call({ body: { rowId: 'row1', sync: true }, bench: { ok: true, synced: false } });
  assert.deepEqual(refused.sent.feed.map(({ type }) => type), ['row_completed'], 'no word of a sync that did not happen');
  const noSignIn = await call({ down: ['sign-in'] });
  assert.deepEqual([noSignIn.status, noSignIn.total], [502, 0]);
});

test('a site whose key is missing is left out, and no key or address reaches the log', async () => {
  const none = await call({ body: { rowId: 'row1', sync: true }, keys: {} });
  assert.deepEqual([none.status, none.total, none.answer.synced], [200, 0, false]);
  const { logged } = await call({ body: { rowId: 'row1', sync: true }, down: ['feed', 'tools', 'bench'] });
  assert.equal(logged.length, 3);
  assert.doesNotMatch(logged.join('\n'), /feed-key|tool-key|sync-key|@|ann/);
});
