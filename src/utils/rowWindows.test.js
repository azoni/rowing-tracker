import { getRowWindows } from './rowWindows';

test('after a row the windows come one at a time', () => {
  const state = { isSaving: true, record: 12000, arrival: { label: 'San Francisco' }, share: true };
  const open = () => Object.entries(getRowWindows(state)).filter(([, value]) => value).map(([name]) => name);
  expect(open()).toEqual([]);
  state.isSaving = false;
  expect(open()).toEqual(['showPRModal']);
  state.record = null;
  expect(open()).toEqual(['recentMilestone']);
  state.arrival = null;
  expect(open()).toEqual(['showShareModal']);
  state.share = false;
  expect(open()).toEqual([]);
});
