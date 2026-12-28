// The options in the address (?crew=big&light=1). A page that can't have any brings them along itself (build.cjs --page).
const params = new URLSearchParams(window.location.search || window.ROWCREW_PREVIEW || '');
export default params;
