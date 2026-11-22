// Applies the saved theme before the page paints, so a light-mode visitor never
// sees a dark flash. It is a separate file because the security policy only
// allows scripts from this site, not inline ones.
(function () {
  try {
    var saved = localStorage.getItem("afterhours-theme");
    if (saved === "light" || saved === "dark")
      document.documentElement.setAttribute("data-theme", saved);
    if (saved === "light") {
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", "#ffffff");
    }
  } catch {
    // Storage can be blocked (private windows). The site stays dark.
  }
})();
