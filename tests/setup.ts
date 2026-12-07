import '@testing-library/jest-dom';

// React components load their pf-* element in an effect (`import(...)`). Load the component
// library up front, so those imports resolve from the module cache at once: otherwise a test file
// can finish, and Vitest tear the environment down, while one is still loading lit (seen on cold
// CI runners as "Cannot load lit ... after the environment was torn down").
await import('../elements/components');
