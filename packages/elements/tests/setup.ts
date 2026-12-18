import '@testing-library/jest-dom';

// Load the whole library up front, so a test's dynamic imports resolve from the module cache at once:
// otherwise a test file can finish, and Vitest tear the environment down, while one is still loading lit.
await import('../src');
