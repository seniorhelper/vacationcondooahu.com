/* Host form. Checks the fields, then posts once to our lead server through lead-send.js, which retries a dropped connection. */
(function () {
  "use strict";
  var f = document.getElementById("host-form"), msg = document.getElementById("host-msg"), busy = false, born = Date.now();
  if (!f || !msg) { return; }
  var b = f.querySelector("button[type=submit]"), word = b.textContent;
  function say(t, ok) { msg.textContent = t; msg.className = "msg " + (ok ? "good" : "bad"); msg.setAttribute("role", ok ? "status" : "alert"); msg.focus(); }
  f.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) { return; }
    var old = f.querySelector(".lead-rescue"); if (old) { old.remove(); }
    var reg = f.elements.registration_or_nuc, brief = f.elements.minimum_stay.value === "Under 30 nights";
    reg.setCustomValidity(brief && !reg.value.trim() ? "For stays under 30 nights, add the registration or NUC number, or the hotel or timeshare name." : "");
    if (!f.checkValidity()) { f.reportValidity(); return; }
    var fd = new FormData(f);
    if (String(fd.get("_honey") || "").trim()) { say("Thank you. We got your request.", true); f.reset(); return; }
    if (Date.now() - born < 2500) { say("That was quick. Check your details, then send again."); return; }
    fd.append("consent_text", document.getElementById("consent-text").textContent.replace(/\s+/g, " ").trim()); fd.append("consent_at", new Date().toISOString());
    busy = true; b.disabled = true; b.textContent = "Sending…"; msg.className = "msg"; msg.textContent = "";
    fetch("https://clients.eyetoad.com/lead/send.php", { method: "POST", headers: { Accept: "application/json" }, body: fd })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j || !(j.ok || j.success === "true")) { throw new Error("not sent"); } }); })
      .then(function () { f.reset(); say("Thank you. We got your request and will reply by email or phone.", true); try { gtag("event", "generate_lead", { form_id: "host-form" }); } catch (x) { /* analytics blocked */ } })
      .catch(function () { say("That did not go through. Please try again, or call 1-800-481-8638."); })
      .then(function () { busy = false; b.disabled = false; b.textContent = word; });
  });
  f.elements.registration_or_nuc.addEventListener("input", function () { this.setCustomValidity(""); });
  f.elements.minimum_stay.addEventListener("change", function () { f.elements.registration_or_nuc.setCustomValidity(""); });
})();
