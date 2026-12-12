// apps/api/src/services/ordering.js

/** Gap between tasks when appending or rebalancing. */
export const ORDER_STEP = 1024;
/** Below this gap, midpoints lose precision and the column is renumbered. */
export const MIN_GAP = 1e-6;

/**
 * Order value for an item placed between `above` and `below` (either may be null).
 * Returns null when the gap is too small and the column must be rebalanced first.
 */
export function orderBetween(above, below) {
  if (above == null && below == null) return ORDER_STEP;
  if (above == null) return below - ORDER_STEP;
  if (below == null) return above + ORDER_STEP;
  if (below - above < MIN_GAP) return null;
  return (above + below) / 2;
}
