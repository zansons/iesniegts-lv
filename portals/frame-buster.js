/* iesniegts.lv is served by GitHub Pages, which cannot send X-Frame-Options or CSP frame-ancestors.
 * If the portal is shown inside another site's frame, leave that frame. */
(function () {
  if (window.top !== window.self) {
    try { window.top.location.replace(window.self.location.href); } catch (_) { document.documentElement.hidden = true; }
  }
})();
