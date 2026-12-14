/* CyberChecklists: progressive enhancements. Every page works without this file. */
(function () {
  "use strict";
  var d = document, w = window, root = d.documentElement;
  var reduce = w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };
  var el = function (tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var store = { get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------------------------------------------------------- header, menu, progress */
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

  var top = el("button", "totop", '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/></svg><span aria-hidden="true">↑</span>');
  top.type = "button"; top.setAttribute("aria-label", "Back to top");
  top.addEventListener("click", function () { w.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
  d.body.appendChild(top);

  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = w.scrollY, max = Math.max(1, root.scrollHeight - w.innerHeight), p = Math.min(1, y / max);
    if (header) header.classList.toggle("scrolled", y > 24);
    if (bar) bar.style.setProperty("--p", p.toFixed(4));
    top.style.setProperty("--p", p.toFixed(4));
    top.classList.toggle("show", y > 700);
    spy();
  }
  w.addEventListener("scroll", function () { if (!ticking) { ticking = true; w.requestAnimationFrame(onScroll); } }, { passive: true });

  /* ---------------------------------------------------------- reveal on scroll */
  var io = "IntersectionObserver" in w ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  function reveal(nodes, stagger) {
    nodes.forEach(function (n, i) {
      if (!io || reduce) { n.classList.add("in"); return; }
      if (n.getBoundingClientRect().top < w.innerHeight * 0.92) { n.classList.add("in"); return; }
      n.classList.add("rv");
      if (stagger) n.style.setProperty("--d", ((i % stagger) * 0.08) + "s");
      io.observe(n);
    });
  }
  function watch(nodes) { nodes.forEach(function (n) { if (io && !reduce) io.observe(n); else n.classList.add("in"); }); }

  /* ---------------------------------------------------------- guide pages */
  if (prose) {
    // reading time
    var words = (prose.textContent || "").trim().split(/\s+/).length, meta = $(".page-hero .meta");
    if (meta && words > 150) meta.appendChild(el("span", "rt", Math.max(1, Math.round(words / 220)) + " min read"));

    // headings get ids for the contents list
    var used = {};
    var heads = $$(".prose > h2").map(function (h) {
      if (!h.id) {
        var id = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";
        while (used[id] || d.getElementById(id)) id += "-x";
        h.id = id;
      }
      used[h.id] = 1; return h;
    });

    // contents list with scroll-spy
    var toc = $(".toc");
    if (toc && heads.length >= 3) {
      var inner = el("div", "toc-in"), list = el("ol"), mark = el("span", "toc-mark");
      inner.appendChild(el("p", "toc-t", "On this page"));
      heads.forEach(function (h) {
        var li = el("li"), a = el("a"); a.href = "#" + h.id; a.textContent = h.textContent; li.appendChild(a); list.appendChild(li);
      });
      list.appendChild(mark); inner.appendChild(list);
      var cta = el("a", "toc-cta", "<b>How secure is your business?</b>20 questions, instant score, no sign-up. <span>Take the free assessment →</span>");
      cta.href = "security-self-assessment.html"; inner.appendChild(cta);
      toc.appendChild(inner);
      var links = $$("a", list), current = -1;
      w.__spy = function () {
        var idx = 0;
        for (var i = 0; i < heads.length; i++) if (heads[i].getBoundingClientRect().top < 140) idx = i;
        if (idx === current) return; current = idx;
        links.forEach(function (a, i) { a.classList.toggle("on", i === idx); });
        var a = links[idx]; mark.style.setProperty("--t", a.offsetTop + "px"); mark.style.setProperty("--hh", a.offsetHeight + "px");
      };
    }

    reveal($$(".prose > h2"));
    reveal($$(".prose > table, .prose > .card, .prose > details, .prose > pre, .prose > .q, .prose > ol, .prose > ul, .prose > blockquote"), 3);

    // copy buttons on code
    $$(".prose pre").forEach(function (pre) {
      var b = el("button", "copy", "Copy"); b.type = "button";
      b.addEventListener("click", function () {
        var txt = pre.innerText.replace(/\n?Copy(ied)?\s*$/, "");
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () {
          b.textContent = "Copied"; b.classList.add("ok"); setTimeout(function () { b.textContent = "Copy"; b.classList.remove("ok"); }, 1600);
        }, function () {});
      });
      pre.appendChild(b);
    });

    // interactive checklist tables
    var CHECK_HEADS = { "check": 1, "#": 1, "step": 1, "item": 1, "control": 1, "task": 1 };
    $$(".prose table").forEach(function (t, ti) {
      var th = $("thead tr th", t), rows = $$("tbody tr", t);
      if (!th || rows.length < 3 || !CHECK_HEADS[th.textContent.trim().toLowerCase()]) return;
      // an existing blank "Done?" column is replaced by the live checkboxes
      var hs = $$("thead th", t), di = -1;
      hs.forEach(function (h, i) { if (/^done\??$/i.test(h.textContent.trim())) di = i; });
      if (di > -1 && rows.every(function (r) { return r.cells[di] && !r.cells[di].textContent.trim(); })) {
        hs[di].remove(); rows.forEach(function (r) { r.cells[di].remove(); });
      }
      var key = "cc:" + location.pathname + ":" + ti, saved = store.get(key) || [];
      var hc = el("th", "ck-cell"); hc.setAttribute("aria-label", "Done"); hc.textContent = "✓";
      th.parentNode.insertBefore(hc, th);
      var bar = el("div", "ck-bar", '<span class="ck-count"><b>0</b> / ' + rows.length + ' done</span><span class="ck-meter"><i></i></span><button type="button" data-r>Reset</button><button type="button" data-p>Print</button>');
      t.parentNode.insertBefore(bar, t);
      var boxes = rows.map(function (r, i) {
        var td = el("td", "ck-cell"), cb = el("input", "tick"); cb.type = "checkbox";
        var label = (r.cells[1] || r.cells[0]).textContent.trim().slice(0, 80);
        cb.setAttribute("aria-label", "Mark done: " + label);
        cb.checked = saved.indexOf(i) > -1; r.classList.toggle("is-done", cb.checked);
        td.appendChild(cb); r.insertBefore(td, r.firstChild);
        cb.addEventListener("change", function () { r.classList.toggle("is-done", cb.checked); update(cb.checked ? cb : null); });
        return cb;
      });
      function update(src) {
        var on = [], n = 0;
        boxes.forEach(function (b, i) { if (b.checked) { on.push(i); n++; } });
        store.set(key, on);
        $("b", bar).textContent = n;
        $(".ck-meter", bar).style.setProperty("--pct", (n / boxes.length * 100) + "%");
        var done = n === boxes.length; bar.classList.toggle("done", done);
        if (done && src) burst(src);
      }
      $("[data-r]", bar).addEventListener("click", function () { boxes.forEach(function (b) { b.checked = false; b.closest("tr").classList.remove("is-done"); }); update(); });
      $("[data-p]", bar).addEventListener("click", function () { w.print(); });
      update();
    });
  }

  function burst(src) {
    if (reduce) return;
    var r = src.getBoundingClientRect(), cols = ["#34d399", "#22d3ee", "#818cf8", "#fbbf24", "#f472b6"];
    for (var i = 0; i < 46; i++) {
      var c = el("i", "confetti"), a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      c.style.left = r.left + r.width / 2 + "px"; c.style.top = r.top + r.height / 2 + "px";
      c.style.background = cols[i % cols.length];
      c.style.setProperty("--dx", Math.cos(a) * v + "px");
      c.style.setProperty("--dy", Math.sin(a) * v - 140 + Math.random() * 380 + "px");
      c.style.setProperty("--rot", (Math.random() * 900 - 450) + "deg");
      d.body.appendChild(c); setTimeout(c.remove.bind(c), 1500);
    }
  }
  function spy() { if (w.__spy) w.__spy(); }

  /* ---------------------------------------------------------- spotlight hover */
  d.addEventListener("pointermove", function (e) {
    var t = e.target.closest && e.target.closest(".card.cta, .tool, .price");
    if (!t) return;
    var r = t.getBoundingClientRect();
    t.style.setProperty("--mx", (e.clientX - r.left) + "px");
    t.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, { passive: true });

  /* ---------------------------------------------------------- home page */
  var hero = $(".home-hero");
  if (hero) {
    var parts = $(".particles", hero);
    if (parts && !reduce) {
      var pc = ["#34d399", "#22d3ee", "#818cf8"];
      for (var i = 0; i < 26; i++) {
        var p = el("i");
        p.style.setProperty("--x", (Math.random() * 100) + "%");
        p.style.setProperty("--s", (2 + Math.random() * 3) + "px");
        p.style.setProperty("--c", pc[i % 3]);
        p.style.setProperty("--t", (9 + Math.random() * 12) + "s");
        p.style.setProperty("--dl", (-Math.random() * 20) + "s");
        parts.appendChild(p);
      }
    }
    var audit = $(".audit", hero);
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
          if (k < rows.length) {
            var r = rows[k++]; r.classList.add("on", "flash");
            setTimeout(function () { r.classList.remove("flash"); }, 450);
            setp(k); setTimeout(step, k === rows.length ? 3400 : 850);
          } else { k = 0; rows.forEach(function (r) { r.classList.remove("on"); }); setp(0); setTimeout(step, 1000); }
        };
        setTimeout(step, 1300);
      }
    }
    var scan = $(".fx-scan", hero);
    if (scan) scan.style.setProperty("--h", hero.offsetHeight + "px");

    var rw = $(".rw");
    if (rw && !reduce) {
      var list2 = (rw.getAttribute("data-words") || "").split("|"), wi = 0, ci = list2[0].length, del = true;
      (function type() {
        if (del) { ci--; if (ci <= 0) { del = false; wi = (wi + 1) % list2.length; } }
        else { ci++; if (ci >= list2[wi].length) { del = true; rw.textContent = list2[wi]; return setTimeout(type, 1900); } }
        rw.textContent = list2[wi].slice(0, Math.max(0, ci)) || " ";
        setTimeout(type, del ? 38 : 70);
      })();
    }
  }

  // guide directory: counts, collapse, chips, search
  var cats = $$(".cat-card");
  if (cats.length) {
    var total = 0, seen = {};
    cats.forEach(function (c) {
      var lis = $$("li", c); $(".cnt", c).textContent = lis.length;
      lis.forEach(function (li) { var h = $("a", li).getAttribute("href"); if (!seen[h]) { seen[h] = 1; total++; } li._x = $("a", li).textContent; li._t = li._x.toLowerCase(); });
      if (lis.length > 6) {
        lis.slice(6).forEach(function (li) { li.classList.add("more-hidden"); });
        var more = el("button", "more", "Show all " + lis.length + " guides"); more.type = "button";
        more.addEventListener("click", function () {
          var open = c.classList.toggle("expanded");
          lis.slice(6).forEach(function (li) { li.classList.toggle("more-hidden", !open); });
          more.textContent = open ? "Show fewer" : "Show all " + lis.length + " guides";
        });
        c.appendChild(more);
      }
    });
    var gc = $("[data-guides]"); if (gc) gc.setAttribute("data-count", total);

    var chipsBox = $(".chips"), active = "all", q = $("#guide-q"), none = $(".no-hits");
    if (chipsBox) {
      var mk = function (id, label, n) {
        var b = el("button", "chip"); b.type = "button"; b.textContent = label;
        if (n != null) { var nb = d.createElement("b"); nb.textContent = n; b.appendChild(nb); }
        b.setAttribute("aria-pressed", id === "all" ? "true" : "false"); b.dataset.cat = id; chipsBox.appendChild(b); return b;
      };
      mk("all", "All guides", total);
      cats.forEach(function (c) { mk(c.id, c.getAttribute("data-short") || $("h3 .t", c).textContent, $$("li", c).length); });
      chipsBox.addEventListener("click", function (e) {
        var b = e.target.closest(".chip"); if (!b) return;
        active = b.dataset.cat;
        $$(".chip", chipsBox).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        filter();
        if (active !== "all") { var t = d.getElementById(active); if (t && t.getBoundingClientRect().top > w.innerHeight * 0.7) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" }); }
      });
    }
    function paint(a, text, re) {
      a.textContent = "";
      if (!re) { a.textContent = text; return; }
      text.split(re).forEach(function (part, i) {
        if (!part) return;
        if (i % 2) { var mk = d.createElement("mark"); mk.textContent = part; a.appendChild(mk); }
        else a.appendChild(d.createTextNode(part));
      });
    }
    function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
    function filter() {
      var term = q ? q.value.trim().toLowerCase() : "", hits = 0;
      var re = term ? new RegExp("(" + esc(term) + ")", "ig") : null;
      cats.forEach(function (c) {
        var show = active === "all" || c.id === active, n = 0, lis = $$("li", c);
        lis.forEach(function (li, i) {
          var m = !term || li._t.indexOf(term) > -1;
          li.hidden = !m; if (m) n++;
          paint($("a", li), li._x, re && m ? re : null);
          if (term) li.classList.remove("more-hidden"); else li.classList.toggle("more-hidden", i >= 6 && !c.classList.contains("expanded"));
        });
        var mb = $(".more", c); if (mb) mb.hidden = !!term;
        c.hidden = !show || n === 0; if (!c.hidden) hits += n;
      });
      if (none) none.hidden = hits > 0;
    }
    if (q) {
      q.addEventListener("input", filter);
      d.addEventListener("keydown", function (e) {
        if (e.key === "/" && d.activeElement !== q && !/input|textarea|select/i.test(d.activeElement.tagName)) { e.preventDefault(); q.focus(); }
        if (e.key === "Escape" && d.activeElement === q) { q.value = ""; filter(); q.blur(); }
      });
    }
  }

  // count-up numbers
  $$("[data-count]").forEach(function (n) {
    var go = function () {
      var end = +n.getAttribute("data-count"), pre = n.getAttribute("data-pre") || "", suf = n.getAttribute("data-suf") || "";
      if (reduce) { n.textContent = pre + end + suf; return; }
      var t0 = null;
      (function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 4);
        n.textContent = pre + Math.round(end * e) + suf; if (k < 1) w.requestAnimationFrame(step); })(performance.now());
    };
    if (!io) return go();
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); go(); } }, { threshold: 0.5 });
    o.observe(n);
  });

  reveal($$(".sec-h, .tool, .cat-card, .price, .author, .final, .bundle"), 4);
  watch($$(".steps, .save"));

  onScroll();
})();
