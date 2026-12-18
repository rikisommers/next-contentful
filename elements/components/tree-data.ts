/**
 * Tree data for `pf-tree`: nodes read from nested `<ul>`s the page writes (so the tree is in the
 * server HTML), the rows shown for the expanded nodes, and cascading checks. No DOM beyond reading.
 * @module elements/components/tree-data
 */

export interface TreeNode {
  /** What selecting it reports; default its label. Need not be unique. */
  value: string;
  label: string;
  children?: TreeNode[];
  /** Open at first. */
  expanded?: boolean;
  /** Chosen at first. */
  selected?: boolean;
  disabled?: boolean;
  /** A link: Enter and clicks follow it. */
  href?: string;
  /** A short note shown beside the node on hover and keyboard focus (and its description). */
  tooltip?: string;
}

/** A node with its place in the tree. `id` is its path of indexes (`0-2-1`), unique. */
export interface TreeEntry {
  id: string;
  node: TreeNode;
  level: number;
  parent: string | null;
  /** Its position among its siblings (1-based) and how many there are. */
  position: number;
  siblings: number;
  /** Ids of its children. */
  children: string[];
}

/** The nodes written as nested lists: each `<li>` is a node, its own `<ul>` (or `<ol>`) its children. */
export function readTree(list: Element): TreeNode[] {
  return [...list.querySelectorAll(':scope > li')].map((li) => {
    const item = li as HTMLElement;
    const sublist = item.querySelector(':scope > ul, :scope > ol');
    const link = item.querySelector<HTMLAnchorElement>(':scope > a[href]');
    let label = '';
    for (const child of item.childNodes) {
      if (child === sublist) continue;
      label += child.textContent ?? '';
    }
    label = label.replace(/\s+/g, ' ').trim();
    const node: TreeNode = { value: item.dataset.value ?? label, label };
    if (sublist) node.children = readTree(sublist);
    if (item.hasAttribute('data-expanded')) node.expanded = true;
    if (item.hasAttribute('data-selected')) node.selected = true;
    if (item.hasAttribute('data-disabled')) node.disabled = true;
    if (link) node.href = link.getAttribute('href') ?? undefined;
    if (item.title) node.tooltip = item.title;
    return node;
  });
}

/** Every node by id, in document order. */
export function indexTree(nodes: readonly TreeNode[]): Map<string, TreeEntry> {
  const entries = new Map<string, TreeEntry>();
  const walk = (list: readonly TreeNode[], level: number, parent: string | null) => {
    list.forEach((node, index) => {
      const id = parent === null ? String(index) : `${parent}-${index}`;
      const entry: TreeEntry = { id, node, level, parent, position: index + 1, siblings: list.length, children: [] };
      entries.set(id, entry);
      if (parent !== null) entries.get(parent)!.children.push(id);
      if (node.children?.length) walk(node.children, level + 1, id);
    });
  };
  walk(nodes, 1, null);
  return entries;
}

/** The ids shown: every root, and the children of expanded nodes whose ancestors are all expanded. */
export function visibleIds(entries: Map<string, TreeEntry>, expanded: ReadonlySet<string>): string[] {
  const shown: string[] = [];
  for (const entry of entries.values()) {
    let parent = entry.parent;
    let open = true;
    while (parent !== null && open) {
      open = expanded.has(parent);
      parent = entries.get(parent)!.parent;
    }
    if (open) shown.push(entry.id);
  }
  return shown;
}

/** The node and everything under it. */
export function descendants(entries: Map<string, TreeEntry>, id: string): string[] {
  const out = [id];
  for (const child of entries.get(id)?.children ?? []) out.push(...descendants(entries, child));
  return out;
}

/**
 * Checks or unchecks a node and everything under it (disabled nodes keep their state), then sets
 * each ancestor: checked when all its enabled children are.
 */
export function cascade(entries: Map<string, TreeEntry>, checked: ReadonlySet<string>, id: string, on: boolean): Set<string> {
  const next = new Set(checked);
  for (const d of descendants(entries, id)) {
    if (entries.get(d)!.node.disabled && d !== id) continue;
    if (on) next.add(d);
    else next.delete(d);
  }
  let parent = entries.get(id)?.parent ?? null;
  while (parent !== null) {
    const entry = entries.get(parent)!;
    const enabled = entry.children.filter((c) => !entries.get(c)!.node.disabled);
    if (enabled.length && enabled.every((c) => next.has(c))) next.add(parent);
    else next.delete(parent);
    parent = entry.parent;
  }
  return next;
}

/** A node's check state: `mixed` when only some of what's under it is checked. */
export function checkState(entries: Map<string, TreeEntry>, checked: ReadonlySet<string>, id: string): 'true' | 'false' | 'mixed' {
  if (checked.has(id)) return 'true';
  const under = descendants(entries, id).slice(1);
  return under.some((d) => checked.has(d)) ? 'mixed' : 'false';
}
