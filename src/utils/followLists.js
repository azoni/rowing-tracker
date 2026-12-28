// Follows several Firestore lists and says when all of them have arrived. Before the server answers, a list can be empty
// or half filled with what this device happens to know, and every total would be wrong.
// lists: { name: { source, apply(docs) } }. Returns a function that stops following.
export function followLists(onSnapshot, lists, { onReady, onError }) {
  const waiting = new Set(Object.keys(lists));
  const stops = Object.entries(lists).map(([name, { source, apply }]) => onSnapshot(source, { includeMetadataChanges: true }, snapshot => {
    const isFirst = waiting.has(name);
    if (isFirst ? snapshot.metadata.fromCache : !snapshot.docChanges().length) return;
    apply(snapshot.docs);
    if (isFirst && waiting.delete(name) && !waiting.size) onReady();
  }, error => onError(name, error)));
  return () => stops.forEach(stop => stop());
}
