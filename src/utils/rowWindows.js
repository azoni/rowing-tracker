// After a row the windows come one at a time: first the count (while saving), then a new record, a new port, and the card to share.
export const getRowWindows = ({ isSaving, record, arrival, share }) => ({
  showPRModal: isSaving ? null : record,
  recentMilestone: isSaving || record ? null : arrival,
  showShareModal: Boolean(share && !isSaving && !record && !arrival),
});
