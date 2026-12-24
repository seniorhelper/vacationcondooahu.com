/* Menu, header and the address on the privacy page. */
(function () {
  "use strict";
  var b = document.getElementById("menu-btn"), n = document.getElementById("nav"), h = document.querySelector(".top");
  function set(open) { n.classList.toggle("open", open); h.classList.toggle("menu-open", open); b.setAttribute("aria-expanded", String(open)); b.querySelector("span").textContent = open ? "Close" : "Menu"; }
  if (b && n) {
    b.addEventListener("click", function () { set(b.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && n.classList.contains("open")) { set(false); b.focus(); } });
    document.addEventListener("click", function (e) { if (n.classList.contains("open") && !h.contains(e.target)) { set(false); } });
  }
  if (h && document.body.classList.contains("home")) {
    var f = function () { h.classList.toggle("solid", window.scrollY > 40); };
    f(); window.addEventListener("scroll", f, { passive: true });
  }
  var at = String.fromCharCode(64), mail = ["info", ["eyetoad", "com"].join(".")].join(at);
  Array.prototype.forEach.call(document.querySelectorAll("[data-eml]"), function (el) { el.href = "mailto:" + mail + "?subject=" + encodeURIComponent("Vacation Condo Oahu privacy"); el.textContent = mail; });
})();
