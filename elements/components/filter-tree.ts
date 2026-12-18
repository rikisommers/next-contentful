/**
 * Structured filters for `pf-filter-form` and `pf-table`: conditions (a field, an operator, a value)
 * in groups joined by "and" or "or", nested a few levels deep. Plain data and pure functions.
 * @module elements/components/filter-tree
 */

export type FilterOperator = 'is' | 'is-not' | 'contains';
export type FilterLogic = 'and' | 'or';

export interface FilterCondition {
  id: string;
  /** The field's key (for `pf-table`, a column key). */
  field: string;
  operator: FilterOperator;
  value: string;
}

export interface FilterGroup {
  id: string;
  logic: FilterLogic;
  children: FilterNode[];
}

export type FilterNode = FilterCondition | FilterGroup;

export interface FilterOption {
  value: string;
  label: string;
}

/** A field people can filter by: with `options`, its value is picked from them; without, typed. */
export interface FilterField {
  key: string;
  label: string;
  options?: FilterOption[];
}

export const FILTER_OPERATORS: readonly FilterOperator[] = ['is', 'is-not', 'contains'];
export const OPERATOR_LABELS: Record<FilterOperator, string> = { is: 'is', 'is-not': 'is not', contains: 'contains' };

/** How deep groups may nest by default: the top group and two levels inside it. */
export const MAX_FILTER_DEPTH = 3;

let next = 0;
/** A new id for a condition or group. */
export const filterId = (prefix = 'f'): string => `${prefix}${++next}`;

export const isGroup = (node: FilterNode): node is FilterGroup => Array.isArray((node as FilterGroup).children);

/** An empty top-level group. */
export const emptyFilters = (logic: FilterLogic = 'and'): FilterGroup => ({ id: 'root', logic, children: [] });

/** Every condition in a group, in reading order. */
export function conditionsOf(group: FilterGroup): FilterCondition[] {
  return group.children.flatMap((child) => (isGroup(child) ? conditionsOf(child) : [child]));
}

/** A condition is complete when it names a field and a value. */
export const isComplete = (condition: FilterCondition): boolean => !!condition.field && condition.value.trim() !== '';

/** Whether every condition is complete (an empty group is: it filters nothing). */
export const allComplete = (group: FilterGroup): boolean => conditionsOf(group).every(isComplete);

/**
 * The group tidied: empty groups removed, and a group inside another with one child replaced by that
 * child. The top group keeps its id and logic.
 */
export function normalizeFilters(group: FilterGroup): FilterGroup {
  const children: FilterNode[] = [];
  for (const child of group.children) {
    if (!isGroup(child)) {
      children.push(child);
      continue;
    }
    const tidy = normalizeFilters(child);
    if (!tidy.children.length) continue;
    children.push(tidy.children.length === 1 ? tidy.children[0] : tidy);
  }
  return { ...group, children };
}

/** The group with a node (condition or group) taken out, by id. */
export function removeFilter(group: FilterGroup, id: string): FilterGroup {
  return {
    ...group,
    children: group.children.filter((child) => child.id !== id).map((child) => (isGroup(child) ? removeFilter(child, id) : child)),
  };
}

/** The group with a node replaced, by id. */
export function replaceFilter(group: FilterGroup, id: string, replace: (node: FilterNode) => FilterNode): FilterGroup {
  if (group.id === id) return replace(group) as FilterGroup;
  return {
    ...group,
    children: group.children.map((child) => (child.id === id ? replace(child) : isGroup(child) ? replaceFilter(child, id, replace) : child)),
  };
}

const fold = (text: string): string => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').trim().toLowerCase();

/**
 * Whether a row matches: `is` and `is not` compare whole values, `contains` looks inside them (all
 * case- and accent-insensitive). `text` gives a field's value as shown (default: `String(value)`).
 */
export function matchesFilters(
  row: Record<string, unknown>,
  group: FilterGroup,
  text: (field: string, value: unknown) => string = (_, value) => (value === null || value === undefined ? '' : String(value)),
): boolean {
  const results = group.children.map((child) => {
    if (isGroup(child)) return matchesFilters(row, child, text);
    if (!isComplete(child)) return true;
    const actual = fold(text(child.field, row[child.field]));
    const wanted = fold(child.value);
    if (child.operator === 'contains') return actual.includes(wanted);
    return child.operator === 'is-not' ? actual !== wanted : actual === wanted;
  });
  if (!results.length) return true;
  return group.logic === 'or' ? results.some(Boolean) : results.every(Boolean);
}

/** A condition in words: "Status is Live", using the fields' labels and option labels. */
export function describeFilter(condition: FilterCondition, fields: readonly FilterField[] = []): string {
  const field = fields.find((f) => f.key === condition.field);
  const value = field?.options?.find((o) => o.value === condition.value)?.label ?? condition.value;
  return `${field?.label ?? condition.field} ${OPERATOR_LABELS[condition.operator]} ${value}`;
}
