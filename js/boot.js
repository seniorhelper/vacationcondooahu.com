/* Runs before paint: decides whether the doors start closed (moving scene) or open (still picture). */
(function () {
  var d = document.documentElement; d.classList.add("js");
  if (!window.WebGLRenderingContext || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) { d.classList.add("still"); }
})();
