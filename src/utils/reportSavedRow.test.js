import { reportSavedRow } from './reportSavedRow';

const user = { uid: 'ann', email: 'ann@example.com', getIdToken: async () => 'the.sign.in' };

describe('reportSavedRow', () => {
  const realFetch = global.fetch;
  beforeEach(() => { global.fetch = jest.fn(async () => ({ ok: true })); jest.spyOn(console, 'warn').mockImplementation(() => {}); });
  afterEach(() => { global.fetch = realFetch; jest.restoreAllMocks(); });

  it('sends the row id and the sign-in to the own server, and nothing else about the member', async () => {
    await reportSavedRow(user, { rowId: 'row1', record: { distanceLabel: '5k' }, sync: undefined, meters: 5000 });
    expect(global.fetch).toHaveBeenCalledTimes(1);
    const [address, { method, headers, body }] = global.fetch.mock.calls[0];
    expect(address).toBe('/.netlify/functions/row-saved');
    expect(method).toBe('POST');
    expect(headers.Authorization).toBe('Bearer the.sign.in');
    expect(JSON.parse(body)).toEqual({ rowId: 'row1', record: true, sync: false });
  });

  it('never gets in the way of a row that is saved', async () => {
    global.fetch = jest.fn(async () => { throw new Error('offline'); });
    await expect(reportSavedRow(user, { rowId: 'row1', sync: true })).resolves.toBeUndefined();
    await expect(reportSavedRow({ getIdToken: async () => { throw new Error('signed out'); } }, { rowId: 'row1' })).resolves.toBeUndefined();
  });
});
