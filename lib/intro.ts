export const introDuration = 3920;
export const introTrace = { start: 255, end: 1340 } as const;

// The first paint is dark while the wordmark hydrates. Only the pending
// phase has a deadline. Once mounted, the animation owns its own clock.
export const introBootstrap = `(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const root = document.documentElement;
  root.dataset.intro = "pending";
  setTimeout(() => {
    if (root.dataset.intro === "pending") delete root.dataset.intro;
  }, 6000);
})();`;
