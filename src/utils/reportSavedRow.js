// Tells this site's server that a row was saved. The server passes it on to azoni.ai's activity feed and, for members who
// turned that on in Settings, to Bench Only (netlify/functions/row-saved.js). The row itself is safe by now, so a failure
// here stays quiet.
export const reportSavedRow = async (user, { rowId, record, sync }) => {
  try {
    await fetch('/.netlify/functions/row-saved', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await user.getIdToken()}` },
      body: JSON.stringify({ rowId, record: Boolean(record), sync: Boolean(sync) }),
    });
  } catch (error) {
    console.warn('Could not report the row:', error.message);
  }
};
