// A member saved a row. This tells azoni.ai's activity feed and the tool server, and Bench Only if the member turned
// that on in Settings.
//
// The app sends the row's id with the member's sign-in. Everything that is passed on comes from the saved row and from
// the sign-in, never from the request. The keys are in this site's settings: AGENT_WEBHOOK_SECRET for azoni.ai,
// MCP_ADMIN_KEY for the tool server, CROSS_APP_SYNC_SECRET for Bench Only. A site without its key is left out.
const { projectId, apiKey } = require('../../src/firebase-config.json');

const ACCOUNT = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`;
const ENTRIES = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/entries`;
const FEED = 'https://azoni.netlify.app/.netlify/functions/log-agent-activity';
const TOOL_SERVER = `${process.env.MCP_URL || 'https://azoni-mcp.onrender.com'}/activity/log`;
const BENCH_ONLY = 'https://benchpressonly.com/.netlify/functions/log-external-cardio';
const NEW_ROW = 15 * 60 * 1000;

const reply = (statusCode, body) => ({ statusCode, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Google's answer to "whose sign-in is this?", or null. The address only counts once Google has confirmed it.
const signedIn = async token => {
  const response = await fetch(ACCOUNT, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }), signal: AbortSignal.timeout(3000),
  });
  if (response.status >= 500) throw new Error(`the sign-in check answered ${response.status}`);
  const account = response.ok ? (await response.json()).users?.[0] : null;
  return account && !account.disabled ? { uid: account.localId, email: account.emailVerified ? account.email : null } : null;
};

const inRange = (field, min, max) => {
  const value = Math.floor(field?.integerValue ?? field?.doubleValue);
  return value >= min && value <= max ? value : null;
};
const savedRow = async (rowId, token) => {
  const response = await fetch(`${ENTRIES}/${rowId}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(3000) });
  if (response.status >= 500) throw new Error(`the database answered ${response.status}`);
  if (!response.ok) return null;
  const { fields, createTime } = await response.json();
  return {
    userId: fields.userId?.stringValue,
    meters: inRange(fields.meters, 100, 50000),
    time: inRange(fields.time, 1, 86400),
    calories: inRange(fields.calories, 1, 20000),
    savedAt: createTime,
  };
};

// The row is saved whatever happens here, so a site that can't be reached only leaves a line in the log.
const send = async (site, address, body, headers) => {
  try {
    const response = await fetch(address, {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) throw new Error(`answered ${response.status}`);
    return await response.json().catch(() => null);
  } catch (error) {
    console.error(`[row-saved] ${site}: ${error.message}`);
    return null;
  }
};

const report = (type, title) => {
  const { AGENT_WEBHOOK_SECRET: feedKey, MCP_ADMIN_KEY: toolKey } = process.env;
  const entry = { type, title, source: 'rowcrew' };
  return Promise.all([
    feedKey && send('azoni.ai', FEED, { ...entry, secret: feedKey }),
    toolKey && send('tool server', TOOL_SERVER, entry, { Authorization: `Bearer ${toolKey}` }),
  ]);
};

const syncToBenchOnly = async (rowId, { meters, time, calories, savedAt }, email) => {
  const secret = process.env.CROSS_APP_SYNC_SECRET;
  if (!secret || !email) return false;
  const answer = await send('Bench Only', BENCH_ONLY, { secret, rowId, email, meters, time, calories, date: savedAt });
  return Boolean(answer?.synced);
};

const parse = text => {
  try { return JSON.parse(text) || {}; } catch { return {}; }
};

exports.handler = async event => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'POST only' });
  const token = /^Bearer ([\w.-]+)$/.exec(event.headers.authorization || '')?.[1];
  if (!token) return reply(401, { error: 'Not signed in' });
  const { rowId, record, sync } = parse(event.body);
  if (typeof rowId !== 'string' || !/^[\w-]{1,100}$/.test(rowId)) return reply(400, { error: 'rowId required' });

  try {
    const [member, row] = await Promise.all([signedIn(token), savedRow(rowId, token)]);
    if (!member) return reply(401, { error: 'Not signed in' });
    if (row?.userId !== member.uid || !row.meters) return reply(404, { error: 'No such row' });
    if (!(Date.now() - Date.parse(row.savedAt) < NEW_ROW)) return reply(409, { error: 'Not a new row' });

    const distance = `${row.meters.toLocaleString('en-US')} m`;
    const [synced] = await Promise.all([
      sync === true && syncToBenchOnly(rowId, row, member.email),
      report('row_completed', `Rowed ${distance}`),
      record === true && report('distance_record', `Distance record over ${distance}`),
    ]);
    if (synced) await report('cross_app_sync', `Synced ${distance} to Bench Only`);
    return reply(200, { ok: true, synced });
  } catch (error) {
    console.error(`[row-saved] ${error.message}`);
    return reply(502, { error: 'Could not check the row' });
  }
};
