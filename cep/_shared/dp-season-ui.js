/* DesignPraise special-days bubble for CEP panels. build.py writes dp/dp-season.js = lib/dp-seasons.js + this file.
 * DPSeasonUI.mount(footerEl) puts a small, softly glowing dot in the panel's bottom-right corner, just above the
 * footer, on special days. Hover it for the day; click it for the verse; ✕ hides it until the panel is opened again.
 * It floats over the panel and takes no room of its own.
 * Preview a date: localStorage.setItem("dp.seasonDate", "2026-12-25") then reload. */
(function () {
  "use strict";
  if (typeof DPSeasons === "undefined") return;

  var CSS =
    ".dp-season{position:fixed;right:10px;z-index:40;width:11px;height:11px;border-radius:50%;cursor:pointer;" +
    "background:radial-gradient(circle at 35% 35%,#fff8 0,var(--dp-s) 45%,var(--dp-s2) 100%);" +
    "box-shadow:0 0 0 2px var(--dp-g1),0 0 10px 2px var(--dp-g2);" +
    "animation:dpSeasonGlow 3.2s ease-in-out infinite;outline:none}" +
    ".dp-season[hidden]{display:none}" +
    ".dp-season:focus-visible{box-shadow:0 0 0 2px var(--ink,#fff),0 0 10px 2px var(--dp-s)}" +
    ".dp-season-card{position:fixed;right:8px;z-index:41;width:min(260px,calc(100vw - 16px));box-sizing:border-box;padding:10px 12px 11px;" +
    "border-radius:10px;border:1px solid var(--line,#ffffff22);background:var(--bg,#1a0d3e);color:var(--ink,#f4f0ff);" +
    "box-shadow:0 8px 28px #0007;font:11px/1.45 var(--sans,system-ui);opacity:0;transform:translateY(4px);pointer-events:none;" +
    "transition:opacity .18s cubic-bezier(.16,1,.3,1),transform .18s cubic-bezier(.16,1,.3,1)}" +
    ".dp-season-card.show{opacity:1;transform:none;pointer-events:auto}" +
    ".dp-season-card:before{content:'';position:absolute;left:0;right:0;top:0;height:2px;border-radius:10px 10px 0 0;background:linear-gradient(90deg,var(--dp-s),var(--dp-s2),var(--dp-s3))}" +
    ".dp-season-card .hd{display:flex;align-items:center;gap:8px}" +
    ".dp-season-card .hd i{width:22px;height:22px;flex:none}.dp-season-card .hd i svg{width:100%;height:100%;display:block}" +
    ".dp-season-card b{font-weight:650;flex:1;min-width:0}" +
    ".dp-season-card small{display:block;font:500 10px var(--mono,monospace);color:var(--mute,#b9aee0)}" +
    ".dp-season-card .x{flex:none;width:20px;height:20px;border:0;border-radius:6px;background:transparent;color:var(--mute,#b9aee0);cursor:pointer;font:13px/1 system-ui}" +
    ".dp-season-card .x:hover{background:#ffffff14;color:var(--ink,#fff)}" +
    ".dp-season-card .ln{margin:6px 0 0;color:var(--mute,#b9aee0)}" +
    ".dp-season-card .more{display:none;margin-top:6px}" +
    ".dp-season-card.open .more{display:block}" +
    ".dp-season-card q{display:block;color:var(--ink,#f4f0ff);quotes:'\\201C' '\\201D'}" +
    ".dp-season-card cite{display:block;font:500 10px var(--mono,monospace);margin-top:4px;font-style:normal;color:var(--mute,#b9aee0)}" +
    ".dp-season-card .cr{margin:6px 0 0;font:9px/1.35 var(--sans,system-ui);color:var(--mute,#b9aee0);opacity:.8}" +
    ".dp-season-card .hint{margin-top:6px;font:500 10px var(--mono,monospace);color:var(--mute,#b9aee0)}" +
    ".dp-season-card.open .hint{display:none}" +
    "@keyframes dpSeasonGlow{0%,100%{box-shadow:0 0 0 2px var(--dp-g1),0 0 6px 1px var(--dp-g2)}" +
    "50%{box-shadow:0 0 0 2px var(--dp-g1),0 0 12px 3px var(--dp-g3)}}" +
    "@media (prefers-reduced-motion:reduce){.dp-season{animation:none}.dp-season-card{transition:none}}";

  function today() {
    var when = null;
    try { when = DPSeasons.parse(localStorage.getItem("dp.seasonDate")); } catch (e) {}
    return DPSeasons.get(when || new Date());
  }

  function mount(footer) {
    var s = today();
    if (!s || !footer) return null;
    if (!document.getElementById("dp-season-css")) {
      var st = document.createElement("style"); st.id = "dp-season-css"; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var c = s.colors || [s.accent, s.accent, s.accent];
    function rgba(hex, a) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex)); var n = m ? parseInt(m[1], 16) : 0xa57bff; return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")"; }
    function colours(el) {
      el.style.setProperty("--dp-s", c[0]); el.style.setProperty("--dp-s2", c[1] || c[0]); el.style.setProperty("--dp-s3", c[2] || c[0]);
      el.style.setProperty("--dp-g1", rgba(c[0], 0.25)); el.style.setProperty("--dp-g2", rgba(c[0], 0.45)); el.style.setProperty("--dp-g3", rgba(c[0], 0.7));
    }

    var dot = document.createElement("div");
    dot.className = "dp-season";
    dot.setAttribute("role", "button");
    dot.setAttribute("tabindex", "0");
    dot.setAttribute("aria-label", s.title + " — show more");
    colours(dot);

    var card = document.createElement("div");
    card.className = "dp-season-card";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", s.title);
    colours(card);
    var art = (typeof DPSeasonArt !== "undefined") ? DPSeasonArt.svg(s) : "";
    card.innerHTML = '<div class="hd"><i></i><b></b><button class="x" title="Hide until this panel is opened again" aria-label="Hide">✕</button></div>' +
      '<small></small><p class="ln"></p><div class="more"><q></q><cite></cite><p class="cr"></p></div><div class="hint">Click the dot for the verse</div>';
    card.querySelector("i").innerHTML = art;
    card.querySelector("b").textContent = s.title;
    card.querySelector("small").textContent = s.ref;
    card.querySelector(".ln").textContent = s.line;
    card.querySelector("q").textContent = s.verse;
    card.querySelector("cite").textContent = s.ref + " (ESV)";
    card.querySelector(".cr").textContent = "Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. Used by permission. All rights reserved.";

    // keep both just above the footer, whatever its height
    function place() {
      var fh = footer.getBoundingClientRect ? Math.max(0, window.innerHeight - footer.getBoundingClientRect().top) : 30;
      dot.style.bottom = (fh + 8) + "px";
      card.style.bottom = (fh + 28) + "px";
    }
    place();
    window.addEventListener("resize", place);

    var pinned = false, hideTimer = null;
    function show() { clearTimeout(hideTimer); place(); card.classList.add("show"); }
    function hideSoon() { if (pinned) return; clearTimeout(hideTimer); hideTimer = setTimeout(function () { card.classList.remove("show"); card.classList.remove("open"); }, 220); }
    function toggleOpen() {
      pinned = !card.classList.contains("open");
      card.classList.toggle("open", pinned);
      if (pinned) show(); else hideSoon();
    }
    function dismiss() {
      if (dot.parentNode) dot.parentNode.removeChild(dot);
      if (card.parentNode) card.parentNode.removeChild(card);
      window.removeEventListener("resize", place);
    }
    dot.addEventListener("mouseenter", show);
    dot.addEventListener("mouseleave", hideSoon);
    card.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
    card.addEventListener("mouseleave", hideSoon);
    dot.addEventListener("click", function (e) { e.stopPropagation(); toggleOpen(); });
    dot.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleOpen(); }
      else if (e.key === "Escape") { pinned = false; card.classList.remove("show", "open"); }
    });
    card.querySelector(".x").addEventListener("click", function (e) { e.stopPropagation(); dismiss(); });
    document.addEventListener("click", function (e) { if (pinned && !card.contains(e.target) && e.target !== dot) { pinned = false; card.classList.remove("show", "open"); } });

    document.body.appendChild(card);
    document.body.appendChild(dot);
    return s;
  }

  window.DPSeasonUI = { mount: mount, today: today };
})();
