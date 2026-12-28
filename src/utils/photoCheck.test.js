import { getPhotoVerdict } from './photoCheck';

const read = { status: 'extracted', isRowingMachineDisplay: true, displayType: 'Concept2 PM5', extractedMeters: 5005, confidence: 90 };

describe('getPhotoVerdict', () => {
  it('verifies a row whose meters match the photo, give or take 10%', () => {
    expect(getPhotoVerdict(5005, read)).toEqual({ status: 'verified', reason: 'AI verification passed', confidence: 90, extractedMeters: 5005, displayType: 'Concept2 PM5' });
    expect(getPhotoVerdict(5500, read).status).toBe('verified');
    expect(getPhotoVerdict(5005, { ...read, confidence: 60 }).status).toBe('verified');
  });

  it('lets other meters wait, and says which ones the AI saw', () => {
    expect(getPhotoVerdict(5506, read)).toMatchObject({ status: 'pending_review', reason: 'Entered 5506m but AI detected 5005m', extractedMeters: 5005, confidence: 90 });
    expect(getPhotoVerdict(500, read).status).toBe('pending_review');
  });

  it('lets a photo that was hard to read wait', () => {
    expect(getPhotoVerdict(5005, { ...read, confidence: 59 })).toMatchObject({ status: 'pending_review', reason: 'Low AI confidence - manual review required' });
    expect(getPhotoVerdict(5005, { ...read, confidence: undefined }).status).toBe('pending_review');
    expect(getPhotoVerdict(5005, { ...read, extractedMeters: null })).toEqual({ status: 'pending_review', reason: 'AI could not read meters from display', confidence: 90, displayType: 'Concept2 PM5' });
  });

  it('calls a photo something else than a rowing machine only when the AI said so', () => {
    const reason = 'Image does not appear to be a rowing machine display';
    expect(getPhotoVerdict(5005, { ...read, isRowingMachineDisplay: false, extractedMeters: null }).reason).toBe(reason);
    expect(getPhotoVerdict(5005, { ...read, isRowingMachineDisplay: false })).toEqual({ status: 'pending_review', reason, confidence: 0 });
    // What the server sends when the answer could not be read, and what the app has when the call failed
    expect(getPhotoVerdict(5005, { status: 'pending_review', reason: 'Could not parse response', confidence: 0, isRowingMachineDisplay: null }).reason).toBe('AI verification unavailable');
    expect(getPhotoVerdict(5005, null)).toEqual({ status: 'pending_review', reason: 'AI verification unavailable', confidence: 0 });
  });

  it('names a photo that was used before', () => {
    expect(getPhotoVerdict(5005, { status: 'duplicate', reason: 'This image has already been used', confidence: 0 })).toEqual({ status: 'pending_review', reason: 'This photo was already used for another row', confidence: 0 });
  });
});
