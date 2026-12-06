/**
 * Arrow-key movement for groups of controls (tabs, radio grids), framework-free.
 * @module elements/components/keys
 */

/**
 * The index a key moves to, or null when the key doesn't move.
 * - In a row (`cols` = count): Left/Up and Right/Down step and wrap; Home and End go to the ends.
 * - In a grid (`cols` < count): arrows move one cell and stop at the edges; Home and End go to the
 *   ends of the row, and with Ctrl to the first and last cells.
 */
export function nextIndex(key: string, index: number, count: number, { cols = count, ctrl = false } = {}): number | null {
  if (count < 1 || index < 0) return null;
  const grid = cols < count;
  if (!grid) {
    if (key === 'ArrowRight' || key === 'ArrowDown') return (index + 1) % count;
    if (key === 'ArrowLeft' || key === 'ArrowUp') return (index - 1 + count) % count;
    if (key === 'Home') return 0;
    if (key === 'End') return count - 1;
    return null;
  }
  const row = Math.floor(index / cols);
  const col = index % cols;
  const clamp = (i: number) => Math.min(count - 1, Math.max(0, i));
  switch (key) {
    case 'ArrowRight':
      return col < cols - 1 ? clamp(index + 1) : index;
    case 'ArrowLeft':
      return col > 0 ? index - 1 : index;
    case 'ArrowDown':
      return index + cols < count ? index + cols : index;
    case 'ArrowUp':
      return index - cols >= 0 ? index - cols : index;
    case 'Home':
      return ctrl ? 0 : row * cols;
    case 'End':
      return ctrl ? count - 1 : clamp(row * cols + cols - 1);
    default:
      return null;
  }
}
