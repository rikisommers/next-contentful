/**
 * How far a range input is between its min and max, as a CSS percentage. Kept apart from
 * pf-slider.ts so server code can import it without registering the element.
 */
export function rangeProgress(input: Pick<HTMLInputElement, 'value' | 'min' | 'max'>): string {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  const value = Number(input.value);
  const ratio = max > min ? (value - min) / (max - min) : 0;
  return `${Math.round(Math.min(1, Math.max(0, ratio)) * 10000) / 100}%`;
}
