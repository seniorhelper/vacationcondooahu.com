/* Area match, listing check, host message and cost calculator. Everything stays in the browser. */
(function () {
  "use strict";
  function $(i) { return document.getElementById(i); }
  function el(t, x, c) { var e = document.createElement(t); if (x) { e.textContent = x; } if (c) { e.className = c; } return e; }
  function link(h, x, c) { var a = el("a", x, c); a.href = h; return a; }
  function list(items) { var u = el("ul"); items.forEach(function (i) { u.appendChild(el("li", i)); }); return u; }
  function val(f, n) { var c = f.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : ""; }
  function open(o, v) { o.textContent = ""; o.hidden = false; if (v) { o.setAttribute("data-v", v); } }
  function hot(id, on) { Array.prototype.forEach.call(document.querySelectorAll('[data-a="' + id + '"]'), function (n) { if (n.tagName === "A") { n.classList.toggle("hot", on); } else { n.querySelector(".pin").classList.toggle("hot", on); } }); }

  /* map and list light up together */
  Array.prototype.forEach.call(document.querySelectorAll(".areas a[data-a], .map g[data-a]"), function (n) {
    var id = n.getAttribute("data-a");
    ["mouseenter", "focus"].forEach(function (e) { n.addEventListener(e, function () { hot(id, true); }); });
    ["mouseleave", "blur"].forEach(function (e) { n.addEventListener(e, function () { hot(id, false); }); });
  });

  /* ---- area match ---- */
  var AREAS = {
    waikiki: { n: "Waikīkī", w: "Beach, food, shops and buses are all on foot, and it has the widest choice of legal condos and hotels.", c: "It is busy and loud, and parking costs extra at many buildings. Ask about street noise and which way the lanai faces." },
    "ko-olina": { n: "Ko Olina", w: "Sheltered man-made lagoons, easy paths and a slower resort pace on the dry west side.", c: "Fewer places to eat, and a long drive to town. You will want a car for groceries and day trips." },
    "turtle-bay": { n: "Turtle Bay", w: "The quiet north tip, close to the North Shore beaches and their winter surf.", c: "It is far from almost everything else. Winter waves are often for watching, not swimming, so read the signs and ask a lifeguard." },
    kailua: { n: "Kailua", w: "A real beach town on the windward side, with a wide sandy beach and a local pace.", c: "Mostly residential, so stays under 30 nights are rarely legal. Get the terms of a longer stay in writing." }
  };
  var PTS = {
    who: { couple: { waikiki: 2, "turtle-bay": 1, "ko-olina": 1 }, kids: { "ko-olina": 4, waikiki: 1, kailua: 1 }, friends: { waikiki: 3, "turtle-bay": 1 }, solo: { waikiki: 3, "turtle-bay": 1 } },
    car: { no: { waikiki: 7 }, yes: { "ko-olina": 1, "turtle-bay": 2, kailua: 2 } },
    sea: { calm: { "ko-olina": 4, kailua: 2, waikiki: 1 }, learn: { waikiki: 4 }, watch: { "turtle-bay": 5 }, look: { waikiki: 2, "ko-olina": 2, "turtle-bay": 1 } },
    eve: { out: { waikiki: 4 }, quiet: { "turtle-bay": 3, kailua: 3, "ko-olina": 1 }, resort: { "ko-olina": 4, "turtle-bay": 2, waikiki: 1 } },
    len: { "short": { kailua: -50 }, "long": { kailua: 4 } }
  };
  var m = $("match");
  if (m) {
    m.addEventListener("submit", function (e) {
      e.preventDefault();
      var s = { waikiki: 0, "ko-olina": 0, "turtle-bay": 0, kailua: 0 };
      Object.keys(PTS).forEach(function (q) { var p = PTS[q][val(m, q)] || {}; Object.keys(p).forEach(function (a) { s[a] += p[a]; }); });
      var o = Object.keys(s).sort(function (a, b) { return s[b] - s[a]; }), out = $("match-out"), a = AREAS[o[0]], b = AREAS[o[1]];
      open(out, "ok");
      out.appendChild(el("h3", "Start with " + a.n)); out.appendChild(el("p", a.w));
      var c = el("p"); c.appendChild(el("strong", "The catch: ")); c.appendChild(document.createTextNode(a.c)); out.appendChild(c);
      if (val(m, "car") === "no" && o[0] !== "waikiki") { out.appendChild(el("p", "You said no car. This area is hard work without one, so look at Waikīkī too.")); }
      var r = el("p"); r.appendChild(el("strong", (s[o[0]] - s[o[1]] <= 2 ? "Very close second: " : "Runner-up: ") + b.n + ". ")); r.appendChild(document.createTextNode(b.w)); out.appendChild(r);
      var p = el("p"); p.appendChild(link("/best-areas-for-oahu-condo-stays/#" + o[0], "Read about " + a.n, "more")); p.appendChild(document.createTextNode(" · ")); p.appendChild(link("/check-an-oahu-condo-listing/", "Check a listing there", "more")); out.appendChild(p);
      Object.keys(s).forEach(function (k) { hot(k, k === o[0]); }); out.focus();
    });
  }

  /* ---- listing check ---- */
  var k = $("check");
  if (k) {
    k.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = {}, out = $("check-out"), todo = [], stop = [];
      ["stay", "kind", "num", "tmk", "map", "odd"].forEach(function (n) { v[n] = val(k, n); });
      var hotel = v.kind === "hotel", brief = v.stay === "short";
      if (v.odd === "pay") { stop.push("Do not pay outside the platform. You lose the payment protection that comes with it."); }
      if (v.odd === "lie") { stop.push("A host who asks you to lie to staff is telling you the stay is not allowed."); }
      if (brief && !hotel) {
        if (v.map === "no") { stop.push("The city map does not support this listing. Do not pay unless the city confirms the unit in writing."); }
        if (v.num === "no") { todo.push("Ask for the registration or NUC number. An ad for a stay under 30 days must show it. No reply means no booking."); }
        if (v.num === "look") { todo.push("Look for the number at the end of the description, in the house rules and on the photos."); }
        if (v.map === "todo") { todo.push("Look the address or TMK up on the city's two maps, linked above."); }
      }
      if (brief && v.tmk === "no") { todo.push("Ask for the tax map key (TMK). The city requires it in the ad" + (hotel ? ", even for a hotel or timeshare unit." : ".")); }
      if (v.kind === "unsure") { todo.push("Ask who runs the unit: a hotel, a timeshare or a private owner. The rules differ."); }
      if (!brief) { todo.push("The city's under-30-day registration rule does not cover this stay. Ask for a written agreement and the building's own minimum stay."); }
      if (hotel) { todo.push("Call the front desk and ask if it can see your reservation."); }
      if (stop.length) { open(out, "stop"); out.appendChild(el("h3", "Stop. Do not pay yet.")); out.appendChild(list(stop.concat(todo))); }
      else if (todo.length && !(todo.length === 1 && hotel)) { open(out, "ask"); out.appendChild(el("h3", "Ask first, then decide.")); out.appendChild(list(todo)); }
      else { open(out, "ok"); out.appendChild(el("h3", "Nothing here says stop.")); out.appendChild(list(todo.concat(["Send the host the message below and keep the reply.", "Save the listing, then pay through the platform."]))); }
      out.appendChild(link("#message", "Get the message for the host", "more")); out.focus();
    });
  }

  /* ---- message ---- */
  var mt = $("m-text");
  if (mt) {
    var base = mt.value, u = $("m-unit"), d = $("m-dates");
    var upd = function () { var a = u.value.trim(), b = d.value.trim(); mt.value = base.replace("your condo.", (a ? "your condo at " + a : "your condo") + (b ? " for " + b : "") + "."); };
    u.addEventListener("input", upd); d.addEventListener("input", upd);
    $("m-copy").addEventListener("click", function () {
      var say = function (t) { $("m-said").textContent = t; };
      var old = function () { mt.focus(); mt.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (x) { ok = false; } say(ok ? "Copied." : "Press copy on your keyboard. The text is selected."); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(mt.value).then(function () { say("Copied."); }, old); } else { old(); }
    });
  }

  /* ---- cost ---- */
  var cf = $("cost");
  if (cf) {
    var money = function (n) { return "$" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
    var g = function (i) { var n = parseFloat($(i).value); return isFinite(n) && n > 0 ? n : 0; };
    var run = function () {
      var n = Math.max(1, Math.round(g("nights"))), ppl = Math.max(1, Math.round(g("people"))), tax = (g("t-state") + g("t-city") + g("t-get")) / 100;
      var tot = ["a", "b"].map(function (p) {
        var L = [["Room", g(p + "-rate") * n, "#0a7580"], ["Cleaning", g(p + "-clean"), "#ffc93c"], ["Mandatory fees", g(p + "-res") * n, "#7a3fa0"], ["Taxes", 0, "#c8401d"], ["Booking fee", g(p + "-svc"), "#4f7d2f"], ["Parking", g(p + "-park") * n, "#8a9ea1"]];
        L[3][1] = Math.round((L[0][1] + L[1][1] + L[2][1]) * tax * 100) / 100;
        var t = L.reduce(function (s, x) { return s + x[1]; }, 0), o = $(p + "-out"); o.textContent = "";
        o.appendChild(el("span", "Real price per night")); o.appendChild(el("span", money(t / n), "big"));
        var bar = el("div", "", "bar"), ul = el("ul", "", "keys"); bar.setAttribute("aria-hidden", "true");
        L.forEach(function (x) { if (!x[1]) { return; } var i = el("i"); i.style.width = (x[1] / t * 100) + "%"; i.style.background = x[2]; bar.appendChild(i); var li = el("li"), q = el("i"); q.style.background = x[2]; li.appendChild(q); li.appendChild(el("span", x[0])); li.appendChild(el("b", money(x[1]))); ul.appendChild(li); });
        var li = el("li"); li.appendChild(el("strong", "Total")); li.appendChild(el("b", money(t))); ul.appendChild(li);
        if (ppl > 1) { li = el("li"); li.appendChild(el("span", "Per person")); li.appendChild(el("b", money(t / ppl))); ul.appendChild(li); }
        if (t) { o.appendChild(bar); } o.appendChild(ul); return t;
      });
      var df = Math.abs(tot[0] - tot[1]), w = tot[0] < tot[1] ? "Stay A" : "Stay B";
      $("verdict").textContent = !tot[0] || !tot[1] ? "Enter a nightly rate for both stays to compare them." : df < 1 ? "These two cost the same. Pick the better location." : w + " is cheaper by " + money(df) + " in total, or " + money(df / n) + " a night.";
    };
    cf.addEventListener("input", run); cf.addEventListener("submit", function (e) { e.preventDefault(); run(); }); run();
  }
})();
