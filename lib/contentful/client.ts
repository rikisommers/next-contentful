/**
 * Contentful GraphQL API client
 * @module lib/contentful/client
 */

const CONTENTFUL_GRAPHQL_URL = `https://graphql.contentful.com/content/v1/spaces/${process.env.CONTENTFUL_SPACE_ID}`;

export interface GraphQLResponse<T = Record<string, any>> {
  data: T | null;
  errors?: unknown[];
}

/**
 * Execute a GraphQL query against the Contentful API.
 * Network and API failures are logged and resolve to `{ data: null }` so pages can
 * render a fallback instead of failing the whole build.
 */
export async function fetchGraphQL<T = Record<string, any>>(
  query: string,
  preview = false
): Promise<GraphQLResponse<T>> {
  const token = preview
    ? process.env.CONTENTFUL_PREVIEW_ACCESS_TOKEN
    : process.env.CONTENTFUL_ACCESS_TOKEN;

  const response = await fetch(CONTENTFUL_GRAPHQL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ query }),
  });

  if (!response.ok) {
    console.error(`Contentful API error: ${response.status} ${response.statusText}`);
    return { data: null };
  }

  const json = (await response.json()) as GraphQLResponse<T>;

  if (json.errors) {
    // A link to an unpublished or archived entry is expected (the entry is hidden on purpose);
    // it comes back as `null` and is dropped below. Anything else is a real error.
    const unresolved = json.errors.filter(isUnresolvedLinkError);
    const other = json.errors.filter((e) => !isUnresolvedLinkError(e));
    if (unresolved.length) {
      console.warn(`Contentful: skipped ${unresolved.length} link(s) to unpublished entries`);
    }
    if (other.length) {
      console.error('Contentful GraphQL errors:', other);
    }
  }

  return { ...json, data: dropUnresolvedLinks(json.data) };
}

function isUnresolvedLinkError(error: unknown): boolean {
  const message = (error as { message?: unknown })?.message;
  return typeof message === 'string' && message.includes('cannot be resolved');
}

/**
 * Remove `null` entries from every collection's `items` array. Contentful returns `null` in
 * place of a linked entry that is unpublished or archived, and components expect real entries.
 */
export function dropUnresolvedLinks<V>(value: V): V {
  if (Array.isArray(value)) {
    return value.map((item) => dropUnresolvedLinks(item)) as V;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      out[key] =
        key === 'items' && Array.isArray(child)
          ? child.filter((item) => item !== null).map((item) => dropUnresolvedLinks(item))
          : dropUnresolvedLinks(child);
    }
    return out as V;
  }
  return value;
}

/**
 * Render a value as a GraphQL string literal (quoted and escaped).
 * Use for every value interpolated into a query so input cannot break out of the string.
 */
export function gqlString(value: unknown): string {
  return JSON.stringify(String(value ?? ''));
}

/** Build a Contentful metadata tag filter clause for GraphQL queries. */
export function buildSpaceFilter(space?: string): string {
  if (!space) {
    return '';
  }
  return `, contentfulMetadata: { tags: { id_contains_some: [${gqlString(space)}] } }`;
}
