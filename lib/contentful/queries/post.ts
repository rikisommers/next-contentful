/**
 * GraphQL field definitions for case study / blog post content types
 * @module lib/contentful/queries/post
 */

import { CASE_STUDY_BLOCK_FRAGMENTS } from './fragments';

/** Full fields for a case study / blog post with all blocks */
export const POST_GRAPHQL_FIELDS = `
  sys {
    id
    firstPublishedAt
    publishedAt
  }
  contentfulMetadata {
    tags {
      id
      name
    }
  }
  slug
  title
  subtitle
  color
  protected
  tags
  socialFocus
  relatedCollection(limit: 6) {
    items {
      ... on CaseStudy { slug }
    }
  }
  img {
    title
    url
    description
    contentType
    width
    height
  }
  csblocksCollection(limit: 20) {
    items {
      ${CASE_STUDY_BLOCK_FRAGMENTS}
    }
  }
`;
