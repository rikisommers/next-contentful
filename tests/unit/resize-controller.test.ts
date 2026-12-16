import { afterEach, describe, it, expect, vi } from 'vitest';
import { ResizeController } from '../../elements/components/resize-controller';

afterEach(() => localStorage.clear());

const make = (storageKey?: string) => {
  const onChange = vi.fn();
  return { c: new ResizeController({ storageKey, onChange }), onChange };
};

describe('ResizeController (ATUI resize-controller)', () => {
  it('drags size from one panel to the next, within both panels’ bounds', () => {
    const { c } = make();
    c.register('a', { defaultSize: 30, minSize: 20, maxSize: 60 });
    c.register('b', { defaultSize: 70, minSize: 30 });
    c.beginDrag('a', 'b', 100, 1000);
    c.updateDrag(200); // +100px of 1000 = +10%
    expect(c.get('a')!.size).toBe(40);
    expect(c.get('b')!.size).toBe(60);
    c.updateDrag(1000); // a's max is 60
    expect(c.get('a')!.size).toBe(60);
    c.updateDrag(-1000); // a's min is 20
    expect(c.get('a')!.size).toBe(20);
    expect(c.get('b')!.size).toBe(80);
    c.endDrag();
  });

  it('gives an unsized panel its share of what is left on the first drag', () => {
    const { c } = make();
    c.register('a', { defaultSize: 40 });
    c.register('b', {});
    c.register('c', {});
    expect(c.get('b')!.size).toBeNull();
    c.nudge('a', 'b', 5);
    expect(c.get('a')!.size).toBe(45);
    expect(c.get('b')!.size).toBe(25); // 30 (half of 60) − 5
    expect(c.get('c')!.size).toBeNull();
  });

  it('snaps a collapsible panel shut near its minimum, reopens it, and expands to its last size', () => {
    const { c } = make();
    c.register('a', { defaultSize: 30, minSize: 20, collapsible: true });
    c.register('b', { defaultSize: 70 });
    c.nudge('a', 'b', -9); // 21: within 2 of the minimum
    expect(c.get('a')).toMatchObject({ size: 0, collapsed: true });
    c.nudge('a', 'b', 3); // past collapsed + 2: reopens at the minimum
    expect(c.get('a')).toMatchObject({ size: 20, collapsed: false });
    c.nudge('a', 'b', 15);
    // Collapsing gives the neighbour the space, so the sizes still fill the group, and expanding takes it back.
    c.collapse('a', 'b');
    expect(c.get('a')).toMatchObject({ size: 0, collapsed: true });
    expect(c.get('b')!.size).toBe(100);
    c.expand('a', 'b');
    expect(c.get('a')).toMatchObject({ size: 35, collapsed: false });
    expect(c.get('b')!.size).toBe(65);
  });

  it('expanding takes no more than the neighbour can give above its minimum', () => {
    const { c } = make();
    c.register('a', { defaultSize: 40, minSize: 20, collapsible: true });
    c.register('b', { defaultSize: 60, minSize: 30 });
    c.collapse('a', 'b');
    c.nudge('a', 'b', 0);
    c.get('b')!.size = 80; // as if a third panel had taken some of the room meanwhile
    c.expand('a', 'b');
    expect(c.get('a')!.size).toBe(40);
    expect(c.get('b')!.size).toBe(40);
    c.collapse('a', 'b');
    c.get('b')!.size = 45;
    c.expand('a', 'b');
    expect(c.get('a')!.size).toBe(20); // at least its minimum
    expect(c.get('b')!.size).toBe(25);
  });

  it('Home collapses (or goes to the minimum), End to the maximum, and resetPair back to defaults', () => {
    const { c } = make();
    c.register('a', { defaultSize: 30, minSize: 10, maxSize: 80 });
    c.register('b', { defaultSize: 70, minSize: 30 });
    c.jumpToBound('a', 'b', false);
    expect(c.get('a')!.size).toBe(70); // 100 − b's minimum
    c.jumpToBound('a', 'b', true);
    expect(c.get('a')!.size).toBe(10);
    c.resetPair('a', 'b');
    expect([c.get('a')!.size, c.get('b')!.size]).toEqual([30, 70]);
  });

  it('remembers sizes under the storage key, clamped to the current bounds', () => {
    const first = make('split').c;
    first.register('a', { defaultSize: 30 });
    first.register('b', { defaultSize: 70 });
    first.nudge('a', 'b', 20);
    expect(JSON.parse(localStorage.getItem('split')!)).toEqual({ a: 50, b: 50 });

    const second = make('split').c;
    second.register('a', { defaultSize: 30, maxSize: 40 });
    expect(second.get('a')!.size).toBe(40);
  });

  it('a panel saved collapsed comes back collapsed, and expands to its default', () => {
    localStorage.setItem('shut', JSON.stringify({ a: 0, b: 100 }));
    const { c } = make('shut');
    c.register('a', { defaultSize: 25, minSize: 15, collapsible: true });
    c.register('b', { defaultSize: 75 });
    expect(c.get('a')).toMatchObject({ size: 0, collapsed: true });
    c.expand('a', 'b');
    expect([c.get('a')!.size, c.get('b')!.size]).toEqual([25, 75]);
  });

  it('a panel that leaves and comes back keeps its size; unknown or broken storage is ignored', () => {
    localStorage.setItem('broken', '{nope');
    const { c, onChange } = make('broken');
    c.register('a', { defaultSize: 30 });
    c.register('b', { defaultSize: 70 });
    c.nudge('a', 'b', 10);
    c.unregister('a');
    c.register('a', { defaultSize: 30 });
    expect(c.get('a')!.size).toBe(40);
    expect(onChange).toHaveBeenCalled();
  });
});
