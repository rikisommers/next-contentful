import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import '../../elements/components/pf-tree';
import type { PfTree } from '../../elements/components/pf-tree';
import { cascade, checkState, indexTree, readTree, visibleIds } from '../../elements/components/tree-data';

afterEach(() => document.body.replaceChildren());

const TREE = `
  <ul>
    <li data-expanded>Design
      <ul>
        <li data-value="tokens">Tokens</li>
        <li>Components
          <ul><li>Button</li><li data-disabled>Card</li><li>Chip</li></ul>
        </li>
      </ul>
    </li>
    <li><a href="/build">Build</a></li>
    <li>Research<ul><li>Interviews</li></ul></li>
  </ul>`;

const mount = async (attrs = '', markup = TREE) => {
  document.body.innerHTML = `<pf-tree label="Project" ${attrs}>${markup}</pf-tree>`;
  const el = document.querySelector('pf-tree') as PfTree;
  await el.updateComplete;
  const root = el.shadowRoot!;
  const items = () => [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')];
  const labels = () => items().map((i) => i.querySelector('.label')!.textContent!.trim());
  const item = (label: string) => items().find((i) => i.querySelector('.label')!.textContent!.trim() === label)!;
  const focused = () => root.activeElement?.querySelector('.label')?.textContent?.trim();
  const key = async (k: string) => {
    (root.activeElement ?? items()[0]).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, composed: true, cancelable: true }));
    await el.updateComplete;
    await el.updateComplete;
  };
  return { el, root, items, labels, item, focused, key };
};

describe('tree data', () => {
  it('reads nodes, values, states and links from nested lists', () => {
    document.body.innerHTML = TREE;
    const nodes = readTree(document.querySelector('ul')!);
    expect(nodes.map((n) => n.label)).toEqual(['Design', 'Build', 'Research']);
    expect(nodes[0].expanded).toBe(true);
    expect(nodes[0].children!.map((n) => n.value)).toEqual(['tokens', 'Components']);
    expect(nodes[0].children![1].children![1].disabled).toBe(true);
    expect(nodes[1].href).toBe('/build');
  });

  it('shows the children of open nodes only', () => {
    const entries = indexTree([{ value: 'a', label: 'a', children: [{ value: 'b', label: 'b', children: [{ value: 'c', label: 'c' }] }] }]);
    expect(visibleIds(entries, new Set())).toEqual(['0']);
    expect(visibleIds(entries, new Set(['0']))).toEqual(['0', '0-0']);
    expect(visibleIds(entries, new Set(['0-0']))).toEqual(['0']);
    expect(entries.get('0-0-0')).toMatchObject({ level: 3, parent: '0-0', position: 1, siblings: 1 });
  });

  it('cascades checks down, skipping disabled nodes, and sets the parents', () => {
    document.body.innerHTML = TREE;
    const entries = indexTree(readTree(document.querySelector('ul')!));
    let checked = cascade(entries, new Set(), '0-1', true);
    expect([...checked].sort()).toEqual(['0-1', '0-1-0', '0-1-2']);
    expect(checkState(entries, checked, '0')).toBe('mixed');
    checked = cascade(entries, checked, '0-0', true);
    expect(checked.has('0')).toBe(true);
    checked = cascade(entries, checked, '0-1-0', false);
    expect(checked.has('0-1')).toBe(false);
    expect(checked.has('0')).toBe(false);
    expect(checkState(entries, checked, '0-1')).toBe('mixed');
  });
});

describe('pf-tree', () => {
  it('keeps its lists in the server HTML', () => {
    expect(renderToString(<pf-tree label="Files"><ul><li>A</li></ul></pf-tree>)).toBe('<pf-tree label="Files"><ul><li>A</li></ul></pf-tree>');
  });

  it('renders a named tree with the open nodes, levels and positions', async () => {
    const { root, labels, item } = await mount();
    const tree = root.querySelector('[role="tree"]')!;
    expect(tree.getAttribute('aria-label')).toBe('Project');
    expect(labels()).toEqual(['Design', 'Tokens', 'Components', 'Build', 'Research']);
    expect(item('Design').getAttribute('aria-expanded')).toBe('true');
    expect(item('Components').getAttribute('aria-expanded')).toBe('false');
    expect(item('Tokens').hasAttribute('aria-expanded')).toBe(false);
    expect(item('Tokens').getAttribute('aria-level')).toBe('2');
    expect(item('Components').getAttribute('aria-posinset')).toBe('2');
    expect(item('Components').getAttribute('aria-setsize')).toBe('2');
    expect(item('Build').querySelector('a')!.getAttribute('href')).toBe('/build');
    // One Tab stop.
    expect(root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(item('Design').tabIndex).toBe(0);
  });

  it('moves with the arrow keys, opening and closing nodes', async () => {
    const { el, item, labels, focused, key } = await mount();
    const onExpand = vi.fn();
    el.addEventListener('pf-expand', (e) => onExpand((e as CustomEvent).detail));
    item('Design').focus();
    await key('ArrowDown');
    expect(focused()).toBe('Tokens');
    await key('ArrowDown');
    await key('ArrowRight'); // opens Components
    expect(onExpand).toHaveBeenLastCalledWith({ value: 'Components', expanded: true });
    expect(labels()).toContain('Button');
    await key('ArrowRight'); // into its first child
    expect(focused()).toBe('Button');
    await key('ArrowLeft'); // to the parent
    expect(focused()).toBe('Components');
    await key('ArrowLeft'); // closes it
    expect(labels()).not.toContain('Button');
    await key('End');
    expect(focused()).toBe('Research');
    await key('Home');
    expect(focused()).toBe('Design');
    await key('*'); // opens the siblings
    expect(labels()).toContain('Interviews');
    await key('r'); // typeahead
    expect(focused()).toBe('Research');
  });

  it('chooses one node with Enter, Space or a click', async () => {
    const { el, item, key } = await mount();
    const onChange = vi.fn();
    el.addEventListener('pf-change', (e) => onChange((e as CustomEvent).detail));
    item('Tokens').focus();
    await key(' ');
    expect(item('Tokens').getAttribute('aria-selected')).toBe('true');
    expect(onChange).toHaveBeenLastCalledWith({ value: 'tokens', values: ['tokens'] });
    item('Research').click();
    await el.updateComplete;
    expect(el.value).toBe('Research');
    expect(item('Tokens').getAttribute('aria-selected')).toBe('false');
  });

  it('opens and closes from the toggle, and skips disabled nodes', async () => {
    const { el, root, item, labels } = await mount();
    item('Components').querySelector<HTMLElement>('.toggle')!.click();
    await el.updateComplete;
    expect(labels()).toContain('Card');
    expect(item('Card').getAttribute('aria-disabled')).toBe('true');
    item('Card').click();
    await el.updateComplete;
    expect(el.value).toBe('');
    expect(root.querySelector('[aria-selected="true"]')).toBeNull();
  });

  it('checks nodes in cascade with selection="multiple"', async () => {
    const { el, root, item } = await mount('selection="multiple"');
    expect(root.querySelector('[role="tree"]')!.getAttribute('aria-multiselectable')).toBe('true');
    const onChange = vi.fn();
    el.addEventListener('pf-change', (e) => onChange((e as CustomEvent).detail));
    item('Components').click();
    await el.updateComplete;
    expect(item('Components').getAttribute('aria-checked')).toBe('true');
    expect(item('Design').getAttribute('aria-checked')).toBe('mixed');
    expect(onChange).toHaveBeenLastCalledWith({ value: 'Components', values: ['Components', 'Button', 'Chip'] });
    item('Tokens').click();
    await el.updateComplete;
    expect(item('Design').getAttribute('aria-checked')).toBe('true');
    item('Design').click();
    await el.updateComplete;
    expect(el.values).toEqual([]);
  });

  it('starts from data-selected, and reveals a node chosen by value', async () => {
    const { el, labels } = await mount('', '<ul><li>A<ul><li data-selected>B</li></ul></li><li>C<ul><li data-value="d">D</li></ul></li></ul>');
    expect(el.value).toBe('B');
    el.value = 'd';
    await el.updateComplete;
    expect(labels()).toContain('D');
  });

  it('shows items set from script, and opens or closes them all', async () => {
    const { el, labels } = await mount('', '');
    el.items = [{ value: 'x', label: 'X', children: [{ value: 'y', label: 'Y' }] }, { value: 'z', label: 'Z' }];
    await el.updateComplete;
    expect(labels()).toEqual(['X', 'Z']);
    el.expandAll();
    await el.updateComplete;
    expect(labels()).toEqual(['X', 'Y', 'Z']);
    el.collapseAll();
    await el.updateComplete;
    expect(labels()).toEqual(['X', 'Z']);
  });

  it('keeps what is open when the page changes the lists', async () => {
    const { el, item, labels } = await mount();
    item('Components').querySelector<HTMLElement>('.toggle')!.click();
    await el.updateComplete;
    const li = document.createElement('li');
    li.textContent = 'Testing';
    el.querySelector(':scope > ul')!.append(li);
    await new Promise((r) => setTimeout(r));
    await el.updateComplete;
    expect(labels()).toEqual(['Design', 'Tokens', 'Components', 'Button', 'Card', 'Chip', 'Build', 'Research', 'Testing']);
  });
});

describe('pf-tree, more', () => {
  const TIPPED = `<h3 slot="header">Files</h3><ul><li title="The design files" data-expanded>Design<ul><li>Tokens</li></ul></li><li>Build</li></ul>`;

  it('reads a node tooltip from title, and describes its row with it', async () => {
    expect(readTree(new DOMParser().parseFromString(`<ul><li title="Note">A</li></ul>`, 'text/html').querySelector('ul')!)[0].tooltip).toBe('Note');
    const { items } = await mount('', TIPPED);
    expect(items()[0].getAttribute('aria-description')).toBe('The design files');
    expect(items()[1].hasAttribute('aria-description')).toBe(false);
  });

  it('shows the tooltip while a mouse is over the row, and not for nodes without one', async () => {
    const { el, root, items } = await mount('', TIPPED);
    const tip = () => root.querySelector<HTMLElement>('[part="tooltip"]')!;
    const enter = (row: HTMLElement) => {
      const event = new MouseEvent('pointerenter');
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      row.dispatchEvent(event);
    };
    enter(items()[0]);
    await el.updateComplete;
    expect(tip().textContent).toBe('The design files');
    items()[0].dispatchEvent(new MouseEvent('pointerleave'));
    await el.updateComplete;
    expect(tip().textContent).toBe('');
    enter(items()[1]);
    await el.updateComplete;
    expect(tip().textContent).toBe('');
  });

  it('has a header slot above the tree, and a size that reflects', async () => {
    const { el, root } = await mount('size="sm"', TIPPED);
    const slot = root.querySelector('slot[name="header"]')!;
    expect(slot.compareDocumentPosition(root.querySelector('[role="tree"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(el.getAttribute('size')).toBe('sm');
  });
});
