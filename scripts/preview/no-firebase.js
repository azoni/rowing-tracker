// Stands in for src/firebase.js and firebase/firestore in the preview, so no window can read or write anything real.
const nothing = async () => undefined;
export const db = {};
export const auth = {};
export const storage = {};
export const functions = {};
export const doc = () => ({});
export const collection = () => ({});
export const query = () => ({});
export const where = () => ({});
export const orderBy = () => ({});
export const limit = () => ({});
export const arrayUnion = (...values) => values;
export const getDocs = async () => ({ docs: [] });
export const updateDoc = nothing;
