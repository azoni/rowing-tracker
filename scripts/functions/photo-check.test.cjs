// Tests the photo check (verifyRowEntry in functions/index.js) on this machine only: Firebase and Claude are made up, so
// nothing is sent anywhere. The answers are what Claude really said about photos of the crew's monitors.
//   node --test scripts/functions/photo-check.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const Module = require('node:module');

const PHOTO = Buffer.from('a photo').toString('base64');
const HASH = crypto.createHash('sha256').update('a photo').digest('hex');
class HttpsError extends Error { constructor(code, message) { super(message); this.code = code; } }

const asked = []; // the database collections that were read
const rows = [];
const collection = name => {
  let hash;
  const query = {
    where: (field, _, value) => { if (field === 'verificationDetails.imageHash') hash = value; return query; },
    orderBy: () => query,
    limit: () => query,
    get: async () => {
      asked.push(name);
      const found = name === 'entries' ? rows.filter(row => row.imageHash === hash) : [];
      return { empty: !found.length, docs: found.map(row => ({ data: () => row })) };
    },
  };
  return query;
};
const madeUp = {
  'firebase-admin': { apps: ['app'], firestore: Object.assign(() => ({ collection }), { FieldValue: {} }) },
  'firebase-functions': {
    config: () => ({ anthropic: { api_key: 'made-up' } }),
    https: { onCall: run => ({ run }), HttpsError },
    firestore: { document: () => ({ onCreate: run => ({ run }) }) },
  },
};
const realLoad = Module._load;
Module._load = function load(name, ...rest) { return madeUp[name] || realLoad.call(this, name, ...rest); };
const { verifyRowEntry } = require('../../functions/index.js');
Module._load = realLoad;

// Sends a photo in, and lets Claude answer with `content`: an object (a full answer), a text or whole blocks. Like the real
// one it stops at max_tokens; a token is about 3.5 characters.
const check = async (content, { data = { imageBase64: PHOTO, claimedMeters: 0, sessionType: 'free_row' }, auth = { uid: 'ann' }, status = 200 } = {}) => {
  const real = { fetch: global.fetch, log: console.log, error: console.error };
  const requests = [];
  const errors = [];
  console.log = () => {};
  console.error = (...words) => errors.push(words.join(' '));
  global.fetch = async (url, init) => {
    assert.equal(url, 'https://api.anthropic.com/v1/messages');
    const body = JSON.parse(init.body);
    requests.push(body);
    if (status !== 200) return new Response('overloaded', { status });
    const blocks = Array.isArray(content) ? content : [{ type: 'text', text: typeof content === 'string' ? content : JSON.stringify(content, null, 2) }];
    const room = Math.floor(body.max_tokens * 3.5);
    const cut = blocks.some(block => (block.text || '').length > room);
    return Response.json({
      content: blocks.map(block => (block.text ? { ...block, text: block.text.slice(0, room) } : block)),
      stop_reason: cut ? 'max_tokens' : 'end_turn', usage: { input_tokens: 2400, output_tokens: 250 },
    });
  };
  asked.length = 0;
  try {
    return { result: await verifyRowEntry.run(data, { auth }), requests, errors, asked: [...asked] };
  } finally {
    global.fetch = real.fetch;
    Object.assign(console, { log: real.log, error: real.error });
  }
};

const usual = {
  photoShows: 'Concept2 PM5 monitor', onDisplay: '23:02 | 25 s/m\n858 Cal/hr\n291 Cal\n5005 m\n37 split Cal\n6619 projected m 30:00', overallConfidence: 95,
  topLeft: '23:02', projectedFinish: '6619 m 30:00', isRowingMachineDisplay: true, displayType: 'Concept2 PM5', extractedMeters: 5005, extractedTime: '23:02',
  extractedCalories: 291, extractedSplitPace: null, extractedStrokeRate: 25, machineModel: 'Concept2 PM5', workoutType: 'just_row', intervalInfo: null,
};
const setDistance = { ...usual, topLeft: '0 m', extractedMeters: null, extractedCalories: null };

test('reads the usual screen, and leaves the forecast alone', async () => {
  const { result } = await check(usual);
  assert.deepEqual([result.status, result.extractedMeters, result.metersEstimated, result.extractedTime, result.extractedCalories, result.confidence],
    ['extracted', 5005, false, 1382, 291, 95]);
  assert.equal(result.isRowingMachineDisplay, true);
  assert.equal(result.imageHash, HASH);
});

test('leaves room for a long answer', async () => {
  const { result } = await check({ ...usual, onDisplay: `${usual.onDisplay} `.repeat(30) });
  assert.equal(result.extractedMeters, 5005);
});

test('works out a set distance from the total time and the average pace', async () => {
  for (const [projectedFinish, extractedSplitPace, extractedTime, meters, seconds] of [
    ['41:29', '2:04.5 per 500m', '1:50', 10000, 2489], ['4:28', '2:14.2 per 1500m', '2:09', 1000, 268], ['8:28', '2:07.1', '2:12.0', 2000, 508],
    ['38:57', '1:56.9 per 500m', '1:46', 10000, 2337], ['1:31', '1:31.1 per 500m', '1:36', 500, 91],
  ]) {
    const { result } = await check({ ...setDistance, projectedFinish, extractedSplitPace, extractedTime });
    assert.deepEqual([result.extractedMeters, result.metersEstimated, result.extractedTime], [meters, true, seconds]);
  }
});

test('works out a set distance from the total time and the calories', async () => {
  for (const [projectedFinish, extractedCalories, meters] of [
    ['43:28', 629, 10000], ['1:29', 49, 500], ['3:30', 78, 1000], ['7:23', 145, 2000], ['19:41', 338, 5000], ['4:53', 56, 1000],
  ]) {
    const { result } = await check({ ...setDistance, projectedFinish, extractedCalories });
    assert.deepEqual([result.extractedMeters, result.metersEstimated], [meters, true]);
  }
  // Other machines count calories in their own way
  const { result } = await check({ ...setDistance, projectedFinish: '43:28', extractedCalories: 629, displayType: 'WaterRower S4' });
  assert.equal(result.extractedMeters, null);
});

test('reads the meters after a set time, and has no time then', async () => {
  for (const topLeft of [':00', ':00 (countdown)', '.00', '00']) {
    const { result } = await check({ ...usual, topLeft, projectedFinish: '1277 m', extractedMeters: null, extractedTime: '1:54' });
    assert.deepEqual([result.extractedMeters, result.metersEstimated, result.extractedTime], [1277, false, null]);
  }
  const { result } = await check({ ...usual, topLeft: ':00', projectedFinish: null, extractedMeters: 4633 });
  assert.equal(result.extractedMeters, 4633);
  assert.equal((await check({ ...usual, topLeft: '00:45', extractedTime: '00:45' })).result.extractedTime, 45);
});

test('counts intervals as 500 m each', async () => {
  const { result } = await check({ ...usual, topLeft: ':31 r', projectedFinish: null, extractedMeters: null, extractedTime: null, extractedCalories: null,
    extractedSplitPace: '1:38.2 per 500m', workoutType: 'interval', intervalInfo: { count: 3, distance: 500, currentInterval: 3 } });
  assert.deepEqual([result.extractedMeters, result.metersEstimated, result.workoutType], [1500, true, 'interval']);
});

test('gives no meters for a monitor that is too far away', async () => {
  const { result } = await check({ ...setDistance, projectedFinish: null, extractedTime: '1:49', extractedSplitPace: '48:10.8 per 500m', extractedCalories: null, overallConfidence: 75 });
  assert.deepEqual([result.extractedMeters, result.extractedTime, result.isRowingMachineDisplay], [null, null, true]);
});

test('reads other machines and apps', async () => {
  const { result } = await check({ ...usual, topLeft: 'INTENSITY 2:18 /500m', projectedFinish: null, displayType: 'WaterRower S4', extractedTime: '0:23:02', extractedCalories: null });
  assert.deepEqual([result.extractedMeters, result.extractedTime], [5005, 1382]);
  assert.equal((await check({ ...usual, extractedTime: '1:32:10' })).result.extractedTime, 5530);
});

test('takes the last answer if Claude corrected itself, and copes with text and thinking around it', async () => {
  const wrong = { ...usual, extractedMeters: 6619, intervalInfo: { count: 1, distance: 500, currentInterval: 1 } };
  const twice = `\`\`\`json\n${JSON.stringify(wrong)}\n\`\`\`\nWait, 6619 is the forecast {not the total}:\n\`\`\`json\n${JSON.stringify({ ...usual, intervalInfo: { count: 2, distance: 500 } })}\n\`\`\``;
  assert.equal((await check(twice)).result.extractedMeters, 5005);
  assert.equal((await check([{ type: 'thinking', thinking: 'Let me look.' }, { type: 'text', text: JSON.stringify(usual) }])).result.extractedMeters, 5005);
});

test('says that it has no answer, and not that the photo shows something else', async () => {
  for (const [content, options] of [[JSON.stringify(usual).slice(0, 400)], ['I can’t read this.'], ['{}'], [[]], [usual, { status: 529 }]]) {
    const { result, errors } = await check(content, options);
    assert.deepEqual([result.status, result.isRowingMachineDisplay, result.confidence, result.imageHash], ['pending_review', null, 0, HASH]);
    assert.equal(errors.length, 1);
  }
});

test('does not ask about a photo that another row has', async () => {
  rows.push({ imageHash: HASH });
  const { result, requests } = await check(usual);
  rows.length = 0;
  assert.equal(result.status, 'duplicate');
  assert.equal(requests.length, 0);
});

test('only works for members, and only with a photo', async () => {
  await assert.rejects(check(usual, { auth: null }), { code: 'unauthenticated' });
  await assert.rejects(check(usual, { data: { claimedMeters: 0 } }), { code: 'invalid-argument' });
});

test('keeps example readings and past corrections out of the instructions', async () => {
  const { requests, asked: read } = await check(usual, { data: { imageBase64: PHOTO, claimedMeters: 0, sessionType: 'set_distance' } });
  const [photo, instructions] = requests[0].messages[0].content;
  assert.equal(photo.source.data, PHOTO);
  assert.doesNotMatch(instructions.text, /\d:\d\d/);
  assert.match(instructions.text, /"set distance" workout/);
  assert.deepEqual(read, ['entries']);
});
