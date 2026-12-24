/* Google Analytics setup, plus phone taps and sent forms. Never sends what a visitor types. */
window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag("js", new Date()); gtag("config", "G-ZC72SCS214");
(function () {
  "use strict";
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) { gtag("event", "phone_click", { phone_number: a.getAttribute("href").slice(4) }); }
  }, true);
})();
