/**
 * Import before `prismjs`. Prism highlights every code block on the page as soon as it loads,
 * unless `Prism.manual` is already set; that would rewrite code blocks before React hydrates them.
 * BlockCode highlights its own element instead.
 */
if (typeof window !== "undefined") {
  (window as unknown as { Prism?: { manual?: boolean } }).Prism = { manual: true };
}

export {};
