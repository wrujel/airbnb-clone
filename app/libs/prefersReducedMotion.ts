/** For motion started from code; styles use the media query directly. */
const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default prefersReducedMotion;
