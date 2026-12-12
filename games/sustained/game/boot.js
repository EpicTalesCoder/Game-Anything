// Expose window.__GA__ synchronously before Three.js and locale assets finish loading.
(() => {
  const query = new URLSearchParams(location.search);
  const seed = Number(query.get('seed')) || 1;
  const kernel = window.GAKernel(window.GAME_RULES);
  kernel.api.reset(seed);
  window.__GA__ = kernel.api;
  window.__GA_READY__ = false;

  const earlyReplay = [];
  kernel.on((event, descriptor) => {
    earlyReplay.push([event, descriptor]);
  });

  window.SustainedBoot = {
    query,
    seed,
    kernel,
    earlyReplay,
  };
})();
