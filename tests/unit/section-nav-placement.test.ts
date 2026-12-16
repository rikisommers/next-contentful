import { describe, it, expect } from 'vitest';
import { placeRail } from '../../components/post/section-nav';

const VIEW = { width: 1600, height: 900 };
const column = (left: number, right: number, top = -500, bottom = 3000) => ({ left, right, top, bottom });

describe('section nav placement', () => {
  it('sits just outside the column when there is room', () => {
    // 1600 - 1312 = 288 of room; the rail (44) goes 16px from the column.
    expect(placeRail(column(288, 1312), VIEW, 44, 'right').inset).toBe(288 - 16 - 44);
    expect(placeRail(column(288, 1312), VIEW, 44, 'left').inset).toBe(288 - 16 - 44);
  });

  it('overlaps the column edge at the screen edge when there is no room, never moving the content', () => {
    expect(placeRail(column(0, 1600), VIEW, 44, 'right').inset).toBe(16);
    expect(placeRail(column(40, 1560), VIEW, 44, 'left').inset).toBe(16);
  });

  it('shows only while the article is at mid-screen', () => {
    expect(placeRail(column(288, 1312, -200, 2000), VIEW, 44, 'right').visible).toBe(true);
    expect(placeRail(column(288, 1312, 600, 2000), VIEW, 44, 'right').visible).toBe(false);
    expect(placeRail(column(288, 1312, -2000, 300), VIEW, 44, 'right').visible).toBe(false);
  });
});
