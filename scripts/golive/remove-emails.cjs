// One-off: takes the e-mail address out of every member record, because anyone can read those records.
// Firebase sign-in keeps each member's address, and this checks that before it changes anything.
//   node scripts/golive/remove-emails.cjs           counts only, changes nothing
//   node scripts/golive/remove-emails.cjs --apply   takes the addresses out, then counts again
// It uses the Firebase tool's own sign-in and prints numbers, never an address.
const path = require('node:path');
const { execSync } = require('node:child_process');
const project = 'rowing-tracker-c1e5e';
const apply = process.argv.includes('--apply');
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const documents = `projects/${emulator ? process.env.GCLOUD_PROJECT : project}/databases/(default)/documents`;

async function connect() {
  if (emulator) {
    return async (method, base, route, body, query = {}) => {
      const response = await fetch(`http://${emulator}/v1/${route}?${new URLSearchParams(query)}`, {
        method, headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error(`${method} answered ${response.status}`);
      return response.json();
    };
  }
  const tools = path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), 'firebase-tools', 'lib');
  const options = { project, nonInteractive: true };
  const { getGlobalDefaultAccount, setActiveAccount } = require(path.join(tools, 'auth'));
  const account = getGlobalDefaultAccount();
  if (!account) throw new Error('nobody is signed in to the Firebase tool (firebase login)');
  setActiveAccount(options, account);
  await require(path.join(tools, 'requireAuth')).requireAuth(options);
  const { Client } = require(path.join(tools, 'apiv2'));
  const clients = {};
  return async (method, base, route, body, queryParams = {}) => {
    clients[base] ||= new Client({ urlPrefix: base, apiVersion: 'v1' });
    return (await clients[base].request({ method, path: route, queryParams, ...(body ? { body } : {}) })).body;
  };
}
const FIRESTORE = 'https://firestore.googleapis.com';

(async () => {
  const send = await connect();
  // Sorting by a field returns exactly the records that have it, whatever it holds.
  const withAddress = async () => (await send('POST', FIRESTORE, `${documents}:runQuery`, { structuredQuery: {
    from: [{ collectionId: 'users' }], select: { fields: [{ fieldPath: 'email' }] }, orderBy: [{ field: { fieldPath: 'email' } }],
  } })).map(item => item.document).filter(Boolean);

  const found = await withAddress();
  console.log(`Member records that hold an e-mail address: ${found.length}`);
  if (!found.length) return;

  if (!emulator) {
    const accounts = new Map();
    let nextPageToken;
    do {
      const page = await send('GET', 'https://identitytoolkit.googleapis.com', `projects/${project}/accounts:batchGet`, null,
        { maxResults: 500, ...(nextPageToken ? { nextPageToken } : {}) });
      (page.users || []).forEach(user => accounts.set(user.localId, user.email));
      nextPageToken = page.nextPageToken;
    } while (nextPageToken);
    const kept = found.filter(item => {
      const stored = item.fields?.email?.stringValue;
      return !stored || accounts.get(item.name.split('/').pop())?.toLowerCase() === stored.toLowerCase();
    });
    console.log(`Of those, the same address is also kept by Firebase sign-in: ${kept.length}`);
    if (kept.length !== found.length) {
      console.log('Stopped: some addresses exist only in the member record, and removing them would lose them.');
      process.exitCode = 1;
      return;
    }
  }
  if (!apply) { console.log('Nothing changed. Add --apply to take them out.'); return; }

  for (const item of found) {
    await send('PATCH', FIRESTORE, item.name, { fields: {} }, { 'updateMask.fieldPaths': 'email', 'currentDocument.exists': 'true' });
  }
  const left = (await withAddress()).length;
  console.log(`Taken out of ${found.length - left} records. Still there: ${left}`);
  if (left) process.exitCode = 1;
})().catch(error => { console.error('Stopped:', error.message); process.exitCode = 1; });
