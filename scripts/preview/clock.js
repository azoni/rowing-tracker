// ?crew=big always plays on a Sunday at 9:30, when every day of the week has something to show, whatever day it is
// opened. It has to be the first import: the components read the clock while they draw.
if (new URLSearchParams(window.location.search).get('crew') === 'big') {
  const RealDate = Date;
  const sunday = new RealDate();
  sunday.setDate(sunday.getDate() + (7 - sunday.getDay()) % 7);
  sunday.setHours(9, 30, 0, 0);
  const shift = sunday.getTime() - RealDate.now();
  window.Date = class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [RealDate.now() + shift])); }
    static now() { return RealDate.now() + shift; }
  };
}
