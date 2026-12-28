// What the photo check (verifyRowEntry in functions/index.js) means for a row of `meters`. Anything but a clear match waits
// for an admin, who reads the reason. Only the AI's own "no" means "not a rowing machine": without an answer it didn't see
// one either way.
export const getPhotoVerdict = (meters, result) => {
  const { status, isRowingMachineDisplay, extractedMeters, displayType, confidence = 0 } = result || {};
  const wait = (reason, seen = { confidence: 0 }) => ({ status: 'pending_review', reason, ...seen });

  if (status === 'duplicate') return wait('This photo was already used for another row');
  if (isRowingMachineDisplay === false) return wait('Image does not appear to be a rowing machine display');
  if (!extractedMeters) {
    return isRowingMachineDisplay ? wait('AI could not read meters from display', { confidence, displayType }) : wait('AI verification unavailable');
  }

  const seen = { confidence, extractedMeters, displayType };
  if (Math.abs(meters - extractedMeters) > extractedMeters * 0.1) return wait(`Entered ${meters}m but AI detected ${extractedMeters}m`, seen);
  if (confidence < 60) return wait('Low AI confidence - manual review required', seen);
  return { status: 'verified', reason: 'AI verification passed', ...seen };
};
