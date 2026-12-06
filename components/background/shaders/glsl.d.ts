/** GLSL files are imported as plain strings (see the turbopack `rules` in next.config.js). */
declare module '*.glsl' {
  const source: string;
  export default source;
}
