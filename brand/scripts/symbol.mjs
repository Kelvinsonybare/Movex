// Movex symbol: a parcel box carrying a forward arrow, with three speed lines.
// 128 x 112 grid. Box 88 x 88 at (34,14); arrow and parcel tape are cut out of the box.
export const SYM_VB = "0 0 128 112";
const CUTS = `<rect x="34" y="34" width="88" height="5"/><rect x="72" y="14" width="12" height="22"/><path d="M50 56 H86 V45 L109 64 L86 83 V72 H50 Z" stroke-width="2" stroke-linejoin="round"/>`;
let n = 0;
/** ink: box and speed lines. arrow: fill for the cut-outs, or null to cut them out (transparent). */
export function symbolInner(ink = "#111111", arrow = "#FFC700", { lines = true } = {}) {
  const speed = lines ? `<rect x="0" y="46" width="24" height="9" rx="4.5" fill="${ink}"/><rect x="8" y="62" width="18" height="9" rx="4.5" fill="${ink}"/><rect x="4" y="78" width="22" height="9" rx="4.5" fill="${ink}"/>` : "";
  if (arrow) return `${speed}<rect x="34" y="14" width="88" height="88" rx="16" fill="${ink}"/><g fill="${arrow}" stroke="${arrow}">${CUTS}</g>`;
  const id = "mxcut" + ++n;
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="112"><rect width="128" height="112" fill="#fff"/><g fill="#000" stroke="#000">${CUTS}</g></mask></defs>${speed}<rect x="34" y="14" width="88" height="88" rx="16" fill="${ink}" mask="url(#${id})"/>`;
}
