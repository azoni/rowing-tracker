// Checks firestore.rules against the local Firestore emulator. It never talks to the real project.
//   firebase emulators:exec --only firestore --project demo-rowcrew "node scripts/rules/check.cjs"
// Needs Java 21 or newer. The emulator accepts unsigned tokens, so no key or account is involved.
const host = process.env.FIRESTORE_EMULATOR_HOST;
const project = process.env.GCLOUD_PROJECT || 'demo-rowcrew';
if (!host || !project.startsWith('demo-')) {
  console.error('Run this through the emulator with a demo- project (see the top of this file).');
  process.exit(2);
}
const root = `http://${host}/v1/projects/${project}/databases/(default)/documents`;
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = uid => {
  const now = Math.floor(Date.now() / 1000);
  return `${encode({ alg: 'none', typ: 'JWT' })}.${encode({
    iss: `https://securetoken.google.com/${project}`, aud: project, sub: uid, user_id: uid, iat: now, exp: now + 3600, auth_time: now,
    firebase: { sign_in_provider: 'google.com', identities: {} },
  })}.`;
};
const toValue = value => typeof value === 'string' ? { stringValue: value } : typeof value === 'boolean' ? { booleanValue: value }
  : Array.isArray(value) ? { arrayValue: { values: value.map(toValue) } } : { integerValue: String(value) };
const fields = data => ({ fields: Object.fromEntries(Object.entries(data).map(([key, value]) => [key, toValue(value)])) });
const send = async (method, path, { as, data, query = '' } = {}) => {
  const response = await fetch(`${root}/${path}${query}`, {
    method, headers: { 'Content-Type': 'application/json', ...(as ? { Authorization: `Bearer ${as === 'owner' ? 'owner' : token(as)}` } : {}) },
    ...(data ? { body: JSON.stringify(fields(data)) } : {}),
  });
  return response.status;
};
// "owner" skips the rules, like the Admin SDK: it only sets the scene.
const given = (path, data) => send('PATCH', path, { as: 'owner', data });
const create = (as, collection, id, data) => send('POST', collection, { as, data, query: `?documentId=${id}` });
const change = (as, path, data, keys = Object.keys(data)) => send('PATCH', path, { as, data,
  query: '?currentDocument.exists=true&' + keys.map(key => `updateMask.fieldPaths=${key}`).join('&') });
const read = (as, path) => send('GET', path, { as });

const results = [];
const check = async (name, expected, action) => {
  const status = await action();
  const allowed = status === 200;
  const ok = (allowed || status === 403) && allowed === (expected === 'allowed');
  results.push(ok);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${allowed ? 'allowed' : status === 403 ? 'refused' : 'HTTP ' + status}`);
};

(async () => {
  await given('users/old-member', { name: 'Old', email: 'old@example.com', totalMeters: 100 });
  await given('users/new-style', { name: 'New', totalMeters: 100 });
  await given('users/the-admin', { name: 'Admin', isAdmin: true });
  await given('activities/a1', { userId: 'new-style', type: 'group_created' });
  await given('ai_feedback/f1', { userId: 'new-style' });
  await given('entries/e1', { userId: 'new-style', meters: 2000 });
  await given('notifications/n1', { recipientId: 'new-style' });
  await given('reviewQueue/q1', { userId: 'new-style' });

  // The two gaps this file was changed for
  await check('a new member cannot sign up as an admin', 'refused', () => create('sneaky', 'users', 'sneaky', { name: 'Sneaky', isAdmin: true }));
  await check('not even with isAdmin set to false', 'refused', () => create('sneaky2', 'users', 'sneaky2', { name: 'Sneaky', isAdmin: false }));
  await check('a new record cannot hold an e-mail address', 'refused', () => create('mailer', 'users', 'mailer', { name: 'Mailer', email: 'm@example.com' }));
  await check('a member cannot make themselves an admin later', 'refused', () => change('new-style', 'users/new-style', { isAdmin: true }));
  await check('a member cannot add an e-mail address later', 'refused', () => change('new-style', 'users/new-style', { email: 'n@example.com' }));
  await check('a member cannot swap an old e-mail address', 'refused', () => change('old-member', 'users/old-member', { email: 'other@example.com' }));

  // Everyday use has to keep working
  await check('a new member can sign up', 'allowed', () => create('fresh', 'users', 'fresh', { name: 'Fresh', username: 'fresh', photoURL: 'x', totalMeters: 0, uploadCount: 0, createdAt: '2026-12-27' }));
  await check('a member can change their own record', 'allowed', () => change('new-style', 'users/new-style', { name: 'Newer', totalMeters: 200 }));
  await check('a member whose record still holds an address can save too', 'allowed', () => change('old-member', 'users/old-member', { totalMeters: 300 }));
  await check('and the address can be taken out', 'allowed', () => change('old-member', 'users/old-member', {}, ['email']));
  await check('an admin can save their own record', 'allowed', () => change('the-admin', 'users/the-admin', { name: 'The Admin' }));
  await check('a member cannot change someone else’s record', 'refused', () => change('new-style', 'users/old-member', { name: 'Hacked' }));
  await check('nobody can delete a member', 'refused', () => send('DELETE', 'users/new-style', { as: 'new-style' }));
  await check('a visitor can read the crew', 'allowed', () => read(null, 'users/new-style'));
  await check('a visitor can read rows', 'allowed', () => read(null, 'entries/e1'));
  await check('a member can log a row', 'allowed', () => create('new-style', 'entries', 'e2', { userId: 'new-style', meters: 5000 }));
  await check('but not for someone else', 'refused', () => create('new-style', 'entries', 'e3', { userId: 'old-member', meters: 5000 }));
  await check('a visitor cannot log a row', 'refused', () => create(null, 'entries', 'e4', { userId: 'new-style', meters: 5000 }));

  // Feed events were refused for everyone while this section was missing from the live rules
  await check('a visitor can read feed events', 'allowed', () => read(null, 'activities/a1'));
  await check('a member can post their own feed event', 'allowed', () => create('new-style', 'activities', 'a2', { userId: 'new-style', type: 'distance_record' }));
  await check('but not one in another name', 'refused', () => create('new-style', 'activities', 'a3', { userId: 'old-member', type: 'distance_record' }));
  await check('a visitor cannot post feed events', 'refused', () => create(null, 'activities', 'a4', { userId: 'new-style', type: 'distance_record' }));
  await check('a member can send a photo correction', 'allowed', () => create('new-style', 'ai_feedback', 'f2', { userId: 'new-style' }));
  await check('a visitor cannot browse photo corrections', 'refused', () => read(null, 'ai_feedback/f1'));
  await check('nor can a member', 'refused', () => read('new-style', 'ai_feedback/f1'));
  await check('an admin can', 'allowed', () => read('the-admin', 'ai_feedback/f1'));
  await check('a member can start a challenge', 'allowed', () => create('new-style', 'challenges', 'c1', { name: 'January' }));

  await check('a member can read their own notifications', 'allowed', () => read('new-style', 'notifications/n1'));
  await check('but not someone else’s', 'refused', () => read('old-member', 'notifications/n1'));
  await check('the review queue stays closed', 'refused', () => read('the-admin', 'reviewQueue/q1'));

  const failed = results.filter(ok => !ok).length;
  console.log(failed ? `\n${failed} of ${results.length} checks failed` : `\nAll ${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
})().catch(error => { console.error(error); process.exit(2); });
