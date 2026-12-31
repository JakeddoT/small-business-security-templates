/* CyberChecklists: progressive enhancements. Every page works without this file.
   Motion language: Scan (reveals), Verify (ticks), Seal (stamps). */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = w.matchMedia && w.matchMedia("(pointer: fine)").matches;
  var sda = w.CSS && CSS.supports && CSS.supports("animation-timeline: view()");
  if (!sda) root.classList.add("no-sda");
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var el = function (tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var store = { get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  var hasIO = "IntersectionObserver" in w;
  function once(nodes, fn, opts) {
    if (!hasIO) { nodes.forEach(fn); return; }
    var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }); }, opts || { threshold: 0.25 });
    nodes.forEach(function (n) { o.observe(n); });
  }
  function visible(node, fn) { // fn(true|false) as node enters/leaves the viewport
    if (!hasIO || !node) return;
    new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }).observe(node);
  }

  /* ---------------------------------------------------------- header, menu, progress, back to top */
  var header = $("header"), hdr = $(".hdr"), prose = $(".prose");
  if (header && hdr) {
    var btn = el("button", "menu-btn", "<span></span>");
    btn.type = "button"; btn.setAttribute("aria-label", "Menu"); btn.setAttribute("aria-expanded", "false");
    hdr.appendChild(btn);
    btn.addEventListener("click", function () {
      var open = header.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$("header nav a").forEach(function (a) { a.addEventListener("click", function () { header.classList.remove("open"); }); });
  }
  var bar = null;
  if (header && prose) { bar = el("div", "progress"); header.appendChild(bar); }
  var top = el("button", "totop", '<svg viewBox="0 0 50 50" aria-hidden="true"><rect x="2" y="2" width="46" height="46" rx="7"/></svg><span aria-hidden="true">&uarr;</span>');
  top.type = "button"; top.setAttribute("aria-label", "Back to top");
  top.addEventListener("click", function () { w.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  d.body.appendChild(top);

  var spy = null, ticking = false;
  function onScroll() {
    ticking = false;
    var y = w.scrollY, max = Math.max(1, root.scrollHeight - w.innerHeight), p = Math.min(1, y / max);
    if (header) header.classList.toggle("scrolled", y > 24);
    if (bar) bar.style.setProperty("--p", p.toFixed(4));
    top.style.setProperty("--p", p.toFixed(4));
    top.classList.toggle("show", y > 700);
    if (spy) spy();
  }
  w.addEventListener("scroll", function () { if (!ticking) { ticking = true; w.requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------------------------------------------------------- scan reveal (CSS scroll timeline, IO fallback) */
  function reveal(nodes) {
    nodes.forEach(function (n) {
      if (n.closest(".page-hero, .home-hero")) return; // the hero (and its h1) is never hidden
      n.classList.add("reveal");
    });
    if (!sda) {
      if (reduce || !hasIO) { nodes.forEach(function (n) { n.classList.add("in"); }); return; }
      once(nodes, function (n) { n.classList.add("in"); }, { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    }
  }

  // wide tables become labelled cards on phones (guides and hub pages; before the checklists add their own column)
  $$(".prose table, .hub-about table").forEach(function (t) {
    var hs = $$("thead th", t).filter(function (h) { return !h.classList.contains("ck-cell"); });
    if (hs.length < 3) return;
    t.classList.add("stack");
    $$("tbody tr", t).forEach(function (r) { var j = 0; Array.prototype.forEach.call(r.cells, function (c) { if (c.classList.contains("ck-cell")) return; var h = hs[j++]; if (h) c.setAttribute("data-label", h.textContent.trim()); }); });
  });

  /* ---------------------------------------------------------- guide pages */
  var ph = $(".page-hero");
  if (ph) ph.style.setProperty("--hh", ph.offsetHeight + "px");

  if (prose) {
    var used = {};
    var heads = $$(".prose > h2").map(function (h) {
      if (!h.id) {
        var id = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";
        while (used[id] || d.getElementById(id)) id += "-x";
        h.id = id;
      }
      used[h.id] = 1; return h;
    });

    // contents list: each section ticks off as you pass it
    var toc = $(".toc");
    if (toc && heads.length >= 3) {
      var inner = el("div", "toc-in"), list = el("ol"), title = el("p", "toc-t", "<span>On this page</span><b>0/" + heads.length + "</b>");
      inner.appendChild(title);
      heads.forEach(function (h) { var li = el("li"), a = el("a"); a.href = "#" + h.id; a.textContent = h.textContent; li.appendChild(a); list.appendChild(li); });
      inner.appendChild(list);
      var meter = el("div", "toc-meter", "<i></i>"); inner.appendChild(meter);
      var card = $(".prose .card.cta"), kit;
      if (card && $("h3", card) && $(".btn", card)) {
        var h3 = $("h3", card).cloneNode(true), sm = $("small", h3), price = sm ? sm.textContent : "";
        if (sm) sm.remove();
        kit = el("a", "toc-kit"); kit.href = $(".btn", card).getAttribute("href");
        var l1 = el("span", "kl-l"); l1.textContent = price === "Free" ? "Free template" : "Template kit" + (price ? " · " + price : "");
        var b = el("b"); b.textContent = h3.textContent.trim();
        kit.appendChild(l1); kit.appendChild(b); kit.appendChild(el("span", "go2", "Get the template &rarr;"));
      } else {
        kit = el("a", "toc-kit", '<span class="kl-l">Free tool</span><b>How secure is your business?</b>20 questions, instant score. <span class="go2">Take the assessment &rarr;</span>');
        kit.href = "security-self-assessment.html";
      }
      inner.appendChild(kit);
      toc.appendChild(inner);
      var links = $$("a", list), current = -2;
      spy = function () {
        var idx = -1, line = w.innerHeight * 0.35;
        for (var i = 0; i < heads.length; i++) if (heads[i].getBoundingClientRect().top < line) idx = i;
        var ft = $("footer"), end = w.innerHeight + w.scrollY >= root.scrollHeight - 4 || (ft && ft.getBoundingClientRect().top < w.innerHeight && idx === heads.length - 1);
        if (end) idx = heads.length;
        if (idx === current) return; current = idx;
        links.forEach(function (a, i) { a.classList.toggle("on", i === idx); a.classList.toggle("done", i < idx); });
        var n = Math.max(0, Math.min(heads.length, idx));
        $("b", title).textContent = n + "/" + heads.length;
        meter.style.setProperty("--pct", (n / heads.length * 100) + "%");
      };
    }

    reveal($$(".prose > h2, .prose > table, .prose > .card, .prose > details, .prose > pre, .prose > .q, .prose > ol, .prose > ul, .prose > blockquote, .prose > .takeaway, .prose > .next-step, .prose > .kit-strip, .prose > .callout, .prose > .faq, .prose .related li"));

    // copy buttons on code
    $$(".prose pre").forEach(function (pre) {
      var b = el("button", "copy", "Copy"); b.type = "button";
      b.addEventListener("click", function () {
        var txt = pre.innerText.replace(/\n?Cop(y|ied)\s*$/, "");
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () {
          b.textContent = "Copied"; b.classList.add("ok"); setTimeout(function () { b.textContent = "Copy"; b.classList.remove("ok"); }, 1600);
        }, function () {});
      });
      var wrap = el("div", "pre-wrap"); pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre); wrap.appendChild(b);
    });

    // live checklists: verify each item, seal the list when complete
    function checklist(container, items, key, label, before) {
      var saved = store.get(key) || [];
      var barEl = el("div", "ck-bar", '<span class="ck-count"><b>0</b> / ' + items.length + " " + label + '</span><span class="ck-meter"><i></i></span><button type="button" data-r>Reset</button><button type="button" data-p>Print</button>');
      before.parentNode.insertBefore(barEl, before);
      var boxes = items.map(function (it, i) {
        var cb = el("input", "tick"); cb.type = "checkbox";
        cb.setAttribute("aria-label", "Mark done: " + it.text.slice(0, 80));
        cb.checked = saved.indexOf(i) > -1; it.row.classList.toggle("is-done", cb.checked);
        it.mount(cb);
        cb.addEventListener("change", function () { it.row.classList.toggle("is-done", cb.checked); update(cb.checked); });
        return cb;
      });
      function update(fresh) {
        var on = [], n = 0;
        boxes.forEach(function (b, i) { if (b.checked) { on.push(i); n++; } });
        store.set(key, on);
        $("b", barEl).textContent = n;
        $(".ck-meter", barEl).style.setProperty("--pct", (n / boxes.length * 100) + "%");
        var st = $(".stamp", barEl);
        if (n === boxes.length && !st) { st = el("span", "stamp", "Complete"); barEl.appendChild(st); if (!fresh) st.style.animation = "none"; }
        if (n !== boxes.length && st) st.remove();
      }
      $("[data-r]", barEl).addEventListener("click", function () { boxes.forEach(function (b, i) { b.checked = false; items[i].row.classList.remove("is-done"); }); update(); });
      $("[data-p]", barEl).addEventListener("click", function () { w.print(); });
      update(false);
    }
    var CHECK_HEADS = { "check": 1, "#": 1, "step": 1, "item": 1, "control": 1, "task": 1 };
    $$(".prose table").forEach(function (t, ti) {
      var th = $("thead tr th", t), rows = $$("tbody tr", t);
      if (!th || rows.length < 3 || !CHECK_HEADS[th.textContent.trim().toLowerCase()]) return;
      var hs = $$("thead th", t), di = -1;
      hs.forEach(function (h, i) { if (/^(done\??|✔|✓|☐|□)$/i.test(h.textContent.trim())) di = i; });
      if (di > -1 && rows.every(function (r) { return r.cells[di] && /^[\s☐□]*$/.test(r.cells[di].textContent); })) {
        hs[di].remove(); rows.forEach(function (r) { r.cells[di].remove(); });
      }
      var hc = el("th", "ck-cell"); hc.setAttribute("aria-label", "Done"); hc.textContent = "✓";
      th.parentNode.insertBefore(hc, th);
      checklist(t, rows.map(function (r) {
        return { row: r, text: (r.cells[1] || r.cells[0]).textContent.trim(),
                 mount: function (cb) { var td = el("td", "ck-cell"); td.appendChild(cb); r.insertBefore(td, r.firstChild); } };
      }), "cc:" + location.pathname + ":" + ti, "checked", t);
    });
    $$(".prose ul.checks").forEach(function (u, ui) {
      var lis = $$(":scope > li", u);
      if (lis.length < 3) return;
      u.classList.add("live");
      checklist(u, lis.map(function (li) {
        var span = el("span", "lt"); while (li.firstChild) span.appendChild(li.firstChild); li.appendChild(span);
        li.addEventListener("click", function (e) { if (e.target.closest("a, input")) return; var cb = $(".tick", li); cb.checked = !cb.checked; cb.dispatchEvent(new Event("change")); });
        return { row: li, text: span.textContent.trim(), mount: function (cb) { li.insertBefore(cb, span); } };
      }), "cc:" + location.pathname + ":u" + ui, "done", u);
    });
  }

  /* ---------------------------------------------------------- home page */
  var hero = $(".home-hero");
  if (hero) {
    var scan = $(".scan", hero);
    if (scan) scan.style.setProperty("--h", hero.offsetHeight + "px");
    visible(hero, function (on) { hero.classList.toggle("paused", !on); });

    // the control sheet ticks itself off, then gets stamped
    var audit = $(".audit", hero), heroOn = true;
    visible(hero, function (on) { heroOn = on; });
    if (audit) {
      var rows = $$(".ac-row", audit), ring = $(".ring", audit), pct = $(".ring b", audit), k = 0;
      var setp = function (n) {
        ring.style.setProperty("--v", (n / rows.length).toFixed(3));
        pct.textContent = Math.round(n / rows.length * 100) + "%";
        audit.classList.toggle("ready", n === rows.length);
      };
      if (reduce) { rows.forEach(function (r) { r.classList.add("on"); }); setp(rows.length); }
      else {
        rows.forEach(function (r) { r.classList.remove("on"); }); setp(0);
        var step = function () {
          if (!heroOn) return setTimeout(step, 600);
          if (k < rows.length) {
            var r = rows[k++]; r.classList.add("on", "flash");
            setTimeout(function () { r.classList.remove("flash"); }, 450);
            setp(k); setTimeout(step, k === rows.length ? 3800 : 800);
          } else { k = 0; rows.forEach(function (r) { r.classList.remove("on"); }); setp(0); setTimeout(step, 900); }
        };
        setTimeout(step, 900);
      }
      if (fine && !reduce) { // pointer tilt
        hero.addEventListener("pointermove", function (e) {
          var r = audit.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
          audit.style.setProperty("--ry", (x * 10).toFixed(2) + "deg"); audit.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
        });
        hero.addEventListener("pointerleave", function () { audit.style.setProperty("--ry", "0deg"); audit.style.setProperty("--rx", "0deg"); });
      }
    }

    // instant search across every guide on the page
    var q = $("#guide-q"), box = $(".hits");
    if (q && box) {
      var idx = [], seen = {}, gi = $("#guide-index");
      if (gi) { try { JSON.parse(gi.textContent).forEach(function (g) { if (seen[g.h]) return; seen[g.h] = 1; idx.push({ href: g.h, t: g.t, low: g.t.toLowerCase(), code: g.c }); }); } catch (e) {} }
      if (!idx.length) $$("[data-cat] a").forEach(function (a) {
        var href = a.getAttribute("href"); if (seen[href]) return; seen[href] = 1;
        var t = ($(".t", a) || a).textContent.trim(), ul = a.closest("[data-cat]"), code = (ul && ul.getAttribute("data-code")) || "";
        idx.push({ href: href, t: t, low: t.toLowerCase(), code: code });
      });
      q.setAttribute("placeholder", "Search " + idx.length + " free guides" + (w.innerWidth > 620 ? ": ransomware, MFA, HIPAA..." : ""));
      var sel = -1;
      var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
      var render = function () {
        var term = q.value.trim().toLowerCase(); box.textContent = ""; sel = -1;
        if (!term) { box.hidden = true; return; }
        var words = term.split(/\s+/), hits = idx.filter(function (g) { return words.every(function (wd) { return g.low.indexOf(wd) > -1; }); }).slice(0, 8);
        var re = new RegExp("(" + words.map(esc).join("|") + ")", "ig");
        if (!hits.length) { var p = el("p"); p.textContent = "No guide matches “" + q.value.trim() + "”. Try a shorter word."; box.appendChild(p); }
        hits.forEach(function (g, i) {
          var a = el("a"); a.href = g.href; a.style.setProperty("--i", i);
          var s = el("span"); s.textContent = g.code; a.appendChild(s);
          var tx = el("b"); tx.style.fontWeight = "500";
          g.t.split(re).forEach(function (part, j) { if (!part) return; if (j % 2) { var m = d.createElement("mark"); m.textContent = part; tx.appendChild(m); } else tx.appendChild(d.createTextNode(part)); });
          a.appendChild(tx); box.appendChild(a);
        });
        box.hidden = false;
      };
      q.addEventListener("input", render);
      q.addEventListener("keydown", function (e) {
        var as = $$("a", box);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault(); if (!as.length) return;
          sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + as.length) % as.length;
          as.forEach(function (a, i) { a.classList.toggle("on", i === sel); });
        } else if (e.key === "Enter" && as.length) { e.preventDefault(); location.href = (as[sel] || as[0]).getAttribute("href"); }
        else if (e.key === "Escape") { q.value = ""; render(); q.blur(); }
      });
      d.addEventListener("click", function (e) { if (!e.target.closest(".hero-search")) box.hidden = true; });
      q.addEventListener("focus", render);
      d.addEventListener("keydown", function (e) {
        if (e.key === "/" && d.activeElement !== q && !/input|textarea|select/i.test(d.activeElement.tagName)) { e.preventDefault(); q.focus(); }
      });
    }
  }

  // need panels: show 6, expand the rest with a cascade
  $$(".panel").forEach(function (c) {
    var lis = $$("ul > li", c);
    if (lis.length <= 6) return;
    var extra = lis.slice(6);
    extra.forEach(function (li) { li.classList.add("more-hidden"); });
    var more = el("button", "more", "Show all " + lis.length + " guides"); more.type = "button";
    more.setAttribute("aria-expanded", "false");
    more.addEventListener("click", function () {
      var open = c.classList.toggle("expanded");
      extra.forEach(function (li, i) { li.classList.toggle("more-hidden", !open); li.classList.toggle("more-in", open); li.style.setProperty("--i", i); });
      more.textContent = open ? "Show fewer" : "Show all " + lis.length + " guides";
      more.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $("ul", c).after(more);
  });

  once($$(".panel.start .ring"), function (r) { r.style.setProperty("--v", "0.85"); }, { threshold: 0.6 });

  // ticker: each question is "verified" as it passes the centre line
  var ticker = $(".ticker");
  if (ticker && !reduce) {
    var marks = $$(".track i", ticker), live = false, timer = null;
    var tickTick = function () {
      var r = ticker.getBoundingClientRect(), mid = r.left + r.width / 2;
      marks.forEach(function (m) { m.classList.toggle("ok", m.getBoundingClientRect().left < mid); });
    };
    visible(ticker, function (on) {
      live = on; ticker.classList.toggle("paused", !on);
      if (on && !timer) timer = setInterval(tickTick, 180);
      if (!on && timer) { clearInterval(timer); timer = null; }
    });
  }

  // how-it-works: nodes light up in order
  once($$(".steps"), function (s) {
    $$("li", s).forEach(function (li, i) { setTimeout(function () { li.classList.add("lit"); }, reduce ? 0 : 350 + i * 420); });
  }, { threshold: 0.6 });

  // bundle: binder tabs file in, old price struck, new price rolls down
  once($$(".binder"), function (b) {
    b.classList.add("in");
    var o = $(".odo", b); if (!o || reduce) return;
    var to = +o.getAttribute("data-to"), from = 195, t0 = null;
    (function roll(t) {
      if (!t0) t0 = t; var k = Math.min(1, (t - t0 - 500) / 1300); if (k < 0) k = 0;
      var e = 1 - Math.pow(1 - k, 4); o.textContent = "$" + Math.round(from + (to - from) * e);
      if (k < 1) w.requestAnimationFrame(roll);
    })(performance.now());
  }, { threshold: 0.35 });

  // final band: stamp lands; ambient loop pauses offscreen
  var fin = $(".final-in");
  if (fin) { once([fin], function () { fin.parentNode.classList.add("in"); }, { threshold: 0.4 }); visible(fin, function (on) { fin.classList.toggle("paused", !on); }); }

  // magnetic primary buttons
  if (fine && !reduce) {
    $$(".btn").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  // data figures: bars rise on reveal, hover/focus tooltips, stat count-up, copy-citation button
  var figs = $$(".dv");
  if (figs.length) {
    if (!reduce) { figs.forEach(function (f) { f.classList.add("dv-armed"); }); once(figs, function (f) { f.classList.add("in"); }, { threshold: 0.25 }); }
    var tip = el("div", "dv-tip"); tip.setAttribute("role", "status"); d.body.appendChild(tip);
    var show = function (t, x, y) { tip.textContent = t; tip.classList.add("on"); var r = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(w.innerWidth - r.width - 8, x - r.width / 2)) + "px"; tip.style.top = Math.max(8, y - r.height - 14) + "px"; };
    var hide = function () { tip.classList.remove("on"); };
    $$(".dv [data-tip]").forEach(function (g) {
      g.setAttribute("tabindex", "0");
      g.addEventListener("pointermove", function (e) { show(g.getAttribute("data-tip"), e.clientX, e.clientY); });
      g.addEventListener("pointerleave", hide);
      g.addEventListener("focus", function () { var r = g.getBoundingClientRect(); show(g.getAttribute("data-tip"), r.left + r.width / 2, r.top); });
      g.addEventListener("blur", hide);
    });
    w.addEventListener("scroll", hide, { passive: true });
  }
  var stats = $$(".dv-stat b[data-count]");
  if (stats.length && !reduce) once(stats, function (b) {
    var m = /^([\d,.]+)(.*)$/.exec(b.textContent); if (!m) return;
    var raw = m[1], to = parseFloat(raw.replace(/,/g, "")), dec = (raw.split(".")[1] || "").length, t0 = null, comma = raw.indexOf(",") > -1;
    (function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1100), v = to * (1 - Math.pow(1 - k, 3));
      var s = v.toFixed(dec); if (comma) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      b.textContent = s + m[2]; if (k < 1) w.requestAnimationFrame(step); else b.textContent = raw + m[2]; })(performance.now());
  }, { threshold: 0.6 });
  $$(".dv-copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var src = $(btn.getAttribute("data-copy")); if (!src || !navigator.clipboard) return;
      navigator.clipboard.writeText(src.textContent.trim()).then(function () { var o = btn.textContent; btn.textContent = "Copied"; setTimeout(function () { btn.textContent = o; }, 1600); });
    });
  });

  /* ---------------------------------------------------------- Gumroad: where buy buttons go
     Buttons open the Gumroad product page (file list, description, refund terms), so a visitor sees
     what is in a kit before being asked to pay. Only pages that already show the kit in full
     (preview images in .kit-prev) send their buttons straight to checkout with ?wanted=true.
     Free / pay-what-you-want products ignore it. Opt a link out with data-product-page. */
  var fullBox = !!$(".kit-prev");
  var GUARANTEE = "30-day money-back guarantee";
  $$('a[href*="gumroad.com/l/"]').forEach(function (a) {
    var free = /\/l\/dkgifm(\/|\?|#|$)/.test(a.href);
    var isBtn = a.classList.contains("btn") || a.classList.contains("nav-cta");
    if (fullBox && isBtn && !a.hasAttribute("data-product-page")) {
      try { var u = new URL(a.href); u.searchParams.set("wanted", "true"); a.href = u.toString(); } catch (e) {}
    } else if (isBtn && !free) {
      var t = (a.textContent || "").trim();
      if (/^Get the (templates?|bundle|WISP kit)$/i.test(t)) a.textContent = "See what\u2019s inside";
    }
    /* one guarantee line under each paid buy button in a product card */
    var box = a.closest(".card.cta, .doc-buy, .ko-buy, .hero-buy");
    if (box && isBtn && !free && !box.querySelector(".gtee")) {
      var g = d.createElement("span");
      g.className = "gtee"; g.textContent = GUARANTEE;
      g.style.cssText = "display:block;margin-top:.5rem;font-size:.8rem;opacity:.8";
      a.insertAdjacentElement("afterend", g);
    }
  });

  /* ---------------------------------------------------------- sales attribution (UTM)
     Gumroad auto-creates a UTM link for any product or profile URL that carries utm_source, utm_medium
     and utm_campaign, and credits a sale made within 7 days to it (Analytics > Links). Campaign = this
     page, medium = "cpc" when the visit started from a Google ad (remembered for the tab session),
     otherwise "site". No personal data: only the page name and traffic type. */
  var medium = "site";
  try {
    var q = new URLSearchParams(location.search);
    if (q.has("gclid") || q.has("gad_source") || q.has("gbraid") || q.has("wbraid") || q.get("utm_medium") === "cpc") sessionStorage.setItem("cc-cpc", "1");
    if (sessionStorage.getItem("cc-cpc")) medium = "cpc";
  } catch (e) {}
  var campaign = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";
  $$('a[href*="gumroad.com"]').forEach(function (a) {
    try {
      var u = new URL(a.href);
      if (!/(^|\.)gumroad\.com$/.test(u.hostname) || u.hostname === "gumroad.com" || u.searchParams.has("utm_source")) return;
      u.searchParams.set("utm_source", "cyberchecklists");
      u.searchParams.set("utm_medium", medium);
      u.searchParams.set("utm_campaign", campaign);
      /* which button on the page: nav, hero, strip, card, bundle, catalog, footer or inline */
      var spot = a.closest(".hdr") ? "nav" : a.closest(".hero-buy, .ko-buy, .kit-shot") ? "hero" : a.closest(".kit-strip") ? "strip"
        : a.closest(".bundle-up") ? "bundle" : a.closest(".card.cta, .kit-prev") ? "card" : a.closest(".doc-buy, .kit-line") ? "catalog"
        : a.closest("footer, .ft-h") ? "footer" : "inline";
      u.searchParams.set("utm_content", spot);
      a.href = u.toString();
    } catch (e) {}
  });

  /* ---------------------------------------------------------- Cloudflare Web Analytics
     Cookieless page-view counts (no consent banner needed). Only on the live domain, so local
     previews don't count as visits. The token is public by design (it ships in every page). */
  if (location.hostname === "cyberchecklists.com" && !$("script[data-cf-beacon]")) {
    var cf = d.createElement("script");
    cf.defer = true; cf.src = "https://static.cloudflareinsights.com/beacon.min.js";
    cf.setAttribute("data-cf-beacon", '{"token": "361fa5a6700b4cf9bedbe5518d406160"}');
    d.body.appendChild(cf);
  }

  /* ---------------------------------------------------------- Google Ads conversion tracking
     Loads the Google tag (AW-18255390845) on the live domain only. A conversion is counted when a
     visitor clicks through to the Gumroad store (template "Get it" buttons), not on every page view. */
  if (location.hostname === "cyberchecklists.com" && !w.gtag) {
    var AW = "AW-18255390845", AW_CONV = AW + "/5MDECL2IuM0dEP3Q7IBE";
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", AW);
    var gt = d.createElement("script");
    gt.async = true; gt.src = "https://www.googletagmanager.com/gtag/js?id=" + AW;
    d.head.appendChild(gt);
    d.addEventListener("click", function (e) {
      var a = e.target && e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var host = "";
      try { host = new URL(a.href, location.href).hostname; } catch (err) { return; }
      if (!/(^|\.)gumroad\.com$/.test(host)) return;
      /* count paid-kit clicks only: skip the bare store link and the free checklist */
      var code = (new URL(a.href, location.href).pathname.match(/^\/l\/([^\/?#]+)/) || [])[1];
      if (!code || code === "dkgifm") return;
      w.gtag("event", "conversion", { send_to: AW_CONV, value: 1.0, currency: "USD", transport_type: "beacon" });
    }, true);
  }

  reveal($$(".sec-h, .panel, .tile, .tool, .docx, .msp, .ab-head, .alert-band .ab-list li, .nf-in"));
  onScroll();
})();
