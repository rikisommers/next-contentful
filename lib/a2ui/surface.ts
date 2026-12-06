/**
 * A2UI v1.0 agent-to-renderer messages, applied to plain surface state.
 * Framework-free: the result is turned into blocks by `lib/blocks/from-a2ui.ts`.
 * Messages can arrive one at a time (streaming); apply each and re-render.
 * @module lib/a2ui/surface
 */

/** One component instance: an id, its `component` name, and its props on the same object. */
export interface ComponentInstance {
  id: string;
  component: string;
  '@catalogId'?: string;
  [prop: string]: unknown;
}

export type A2uiMessage = { version?: string } & (
  | {
      createSurface: {
        surfaceId: string;
        catalogId?: string;
        components?: ComponentInstance[];
        dataModel?: Record<string, unknown>;
      };
    }
  | { updateComponents: { surfaceId: string; components: ComponentInstance[] } }
  | { updateDataModel: { surfaceId: string; path?: string; value: unknown } }
  | { deleteSurface: { surfaceId: string } }
);

export interface Surface {
  surfaceId: string;
  /** Default catalog for components without their own `@catalogId`. */
  catalogId?: string;
  components: Record<string, ComponentInstance>;
  dataModel: Record<string, unknown>;
}

export type Surfaces = Record<string, Surface>;

/** Problems found while applying messages or building blocks; shown in development. */
export type Issue = string;

const pointerParts = (path: string) =>
  path
    .split('/')
    .slice(1)
    .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));

/** Read a JSON Pointer ("/a/b/0") from the data model. */
export function readPath(model: unknown, path: string): unknown {
  if (path === '' || path === '/') return model;
  let value: unknown = model;
  for (const part of pointerParts(path)) {
    if (value === null || typeof value !== 'object') return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

/** Write a JSON Pointer without mutating; `null` deletes the key. */
export function writePath(model: Record<string, unknown>, path: string | undefined, value: unknown): Record<string, unknown> {
  const parts = !path || path === '/' ? [] : pointerParts(path);
  if (!parts.length) return value && typeof value === 'object' && !Array.isArray(value) ? { ...(value as Record<string, unknown>) } : {};
  const set = (node: unknown, i: number): unknown => {
    const base: Record<string, unknown> = node && typeof node === 'object' ? { ...(node as Record<string, unknown>) } : {};
    const key = parts[i];
    if (i === parts.length - 1) {
      if (value === null) delete base[key];
      else base[key] = value;
    } else base[key] = set(base[key], i + 1);
    return base;
  };
  return set(model, 0) as Record<string, unknown>;
}

const isInstance = (c: unknown): c is ComponentInstance =>
  !!c && typeof c === 'object' && typeof (c as ComponentInstance).id === 'string' && typeof (c as ComponentInstance).component === 'string';

function withComponents(surface: Surface, components: unknown, issues: Issue[]): Surface {
  const next = { ...surface.components };
  for (const c of Array.isArray(components) ? components : []) {
    if (isInstance(c)) next[c.id] = c;
    else issues.push('A component without an id or component name was ignored.');
  }
  return { ...surface, components: next };
}

/** Apply one message. Returns new state; the input is not changed. */
export function applyMessage(surfaces: Surfaces, message: A2uiMessage, issues: Issue[] = []): Surfaces {
  if (message.version && message.version !== '1.0') issues.push(`Message version ${message.version} is not 1.0; applied as 1.0.`);
  if ('createSurface' in message) {
    const { surfaceId, catalogId, components, dataModel } = message.createSurface;
    if (surfaces[surfaceId]) {
      issues.push(`Surface "${surfaceId}" already exists (INTEGRITY_ERROR).`);
      return surfaces;
    }
    const created: Surface = { surfaceId, catalogId, components: {}, dataModel: dataModel && typeof dataModel === 'object' ? { ...dataModel } : {} };
    return { ...surfaces, [surfaceId]: withComponents(created, components, issues) };
  }
  if ('updateComponents' in message) {
    const { surfaceId, components } = message.updateComponents;
    const surface = surfaces[surfaceId];
    if (!surface) {
      issues.push(`updateComponents for unknown surface "${surfaceId}".`);
      return surfaces;
    }
    return { ...surfaces, [surfaceId]: withComponents(surface, components, issues) };
  }
  if ('updateDataModel' in message) {
    const { surfaceId, path, value } = message.updateDataModel;
    const surface = surfaces[surfaceId];
    if (!surface) {
      issues.push(`updateDataModel for unknown surface "${surfaceId}".`);
      return surfaces;
    }
    return { ...surfaces, [surfaceId]: { ...surface, dataModel: writePath(surface.dataModel, path, value) } };
  }
  if ('deleteSurface' in message) {
    const rest = { ...surfaces };
    delete rest[message.deleteSurface.surfaceId];
    return rest;
  }
  issues.push('An unsupported message was ignored.');
  return surfaces;
}

/** Apply messages in order. */
export function applyMessages(messages: A2uiMessage[], issues: Issue[] = [], surfaces: Surfaces = {}): Surfaces {
  return messages.reduce((state, message) => applyMessage(state, message, issues), surfaces);
}
