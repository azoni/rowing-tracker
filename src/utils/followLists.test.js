import { followLists } from './followLists';

const list = (rows, { fromCache = false, changed = true } = {}) => ({
  metadata: { fromCache }, docs: rows, docChanges: () => changed ? rows : [],
});

function follow() {
  const send = {}, fail = {}, seen = { users: [], entries: [] }, stopped = [];
  const onSnapshot = (source, options, next, error) => { send[source] = next; fail[source] = error; return () => stopped.push(source); };
  const onReady = jest.fn(), onError = jest.fn();
  const stop = followLists(onSnapshot, Object.fromEntries(Object.keys(seen).map(name => [name, { source: name, apply: docs => seen[name].push(docs) }])), { onReady, onError });
  return { send, fail, seen, stopped, onReady, onError, stop };
}

test('it is ready once the server has answered for every list', () => {
  const { send, seen, onReady } = follow();
  send.users(list(['me'], { fromCache: true }));
  send.entries(list([], { fromCache: true }));
  expect([seen, onReady.mock.calls.length]).toEqual([{ users: [], entries: [] }, 0]);
  send.users(list(['me', 'you']));
  expect([seen.users, onReady.mock.calls.length]).toEqual([[['me', 'you']], 0]);
  send.entries(list([]));
  expect([seen.entries, onReady.mock.calls.length]).toEqual([[[]], 1]);
});

test('later changes come through, also without a connection, and news about the connection alone does not', () => {
  const { send, seen, onReady } = follow();
  send.users(list(['me'])); send.entries(list(['row-1']));
  send.entries(list(['row-1'], { fromCache: true, changed: false }));
  send.entries(list(['row-2', 'row-1'], { fromCache: true }));
  expect(seen.entries).toEqual([['row-1'], ['row-2', 'row-1']]);
  expect(onReady).toHaveBeenCalledTimes(1);
});

test('a refusal is reported by name, and stopping stops every list', () => {
  const { fail, onError, onReady, stop, stopped } = follow();
  const refusal = new Error('permission-denied');
  fail.entries(refusal);
  expect(onError).toHaveBeenCalledWith('entries', refusal);
  expect(onReady).not.toHaveBeenCalled();
  stop();
  expect(stopped).toEqual(['users', 'entries']);
});
