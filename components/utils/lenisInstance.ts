import Lenis from "lenis";

let lenisInstance: Lenis | null = null;

export function getLenisInstance(): Lenis | null {
  if (!lenisInstance && typeof window !== 'undefined') {
    // Respect the visitor's motion preference: native scrolling instead of smoothing.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({
      duration: 0.6,
      smoothWheel: !reduceMotion,
    });
    lenisInstance = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);
  }

  return lenisInstance;
}

export function destroyLenisInstance() {
  if (lenisInstance) {
    lenisInstance.destroy();
    lenisInstance = null;
  }
}