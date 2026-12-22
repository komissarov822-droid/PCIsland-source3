// Работает внутри страницы: находит плеер (у VK он не в DOM) и читает название трека
(() => {
  let media = null;
  const handlers = {};
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    if (!this.muted) media = this;
    return play.apply(this, args);
  };
  document.addEventListener("playing", e => { if (!e.target.muted) media = e.target; }, true);
  if (navigator.mediaSession) {
    const set = navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    navigator.mediaSession.setActionHandler = (name, fn) => { handlers[name] = fn; set(name, fn); };
  }
  setInterval(() => {
    if (!media || !media.currentSrc) return;
    const m = navigator.mediaSession?.metadata;
    window.postMessage({ pcIsland: "state", state: {
      title: m?.title || document.title, artist: m?.artist || location.hostname,
      art: m?.artwork?.[m.artwork.length - 1]?.src || "",
      position: media.currentTime || 0, duration: Number.isFinite(media.duration) ? media.duration : 0,
      playing: !media.paused && !media.ended
    } }, location.origin);
  }, 1000);
  window.addEventListener("message", e => {
    if (e.source !== window || e.data?.pcIsland !== "command" || !media) return;
    const c = e.data.command;
    if (c === "toggle") return media.paused ? media.play() : media.pause();
    const action = c === "next" ? "nexttrack" : "previoustrack";
    if (handlers[action]) handlers[action]({ action });
    else document.querySelector(c === "next" ? ".ytp-next-button" : ".ytp-prev-button")?.click();
  });
})();
