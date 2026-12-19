/**
 * GraphQL field definitions for page-level content types
 * @module lib/contentful/queries/page
 */

/** Fields for global site settings */
export const GLOBAL_GRAPHQL_FIELDS = `
  sitetitle
  jobTitle
  headline
  summary
  location
  skills
  profileLinks
  resume { url title }
  openToWork
  availability
  chatStarters
  loadingText
  currentTheme
  text
  logo {
    title
    url
  }
  menuCollection(limit: 10) {
    items {
      slug
      title
      icon
    }
  }
`;

/** Fields for footer content */
export const FOOTER_GRAPHQL_FIELDS = `
  title
  content
  cta
  ctalink
  address
  phone
  email
  privacypolicy
  cookiespolicy
  socialCollection {
    items {
      title
      url
      icon { url }
    }
  }
`;

/** Fields for theme entries */
export const THEME_GRAPHQL_FIELDS = `
  sys { id }
  name
  data
`;
