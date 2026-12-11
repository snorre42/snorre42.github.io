/* ===========================================================================
   site.js — builds every page from the data in projects.js.
   No framework, no build step. Loaded with a plain <script> tag so the site
   also works when opened straight off disk (file://), not just over http.

   Responsibilities:
     - the top header on every page, and the player dock
     - the project ledger on the home page
     - the entire body of each project page
     - click-to-load demo iframes and YouTube embeds
     - gallery lightbox
     - footer
     - the music player (in the dock)
     - the two motion moments: the hero entrance and the render wipe
   =========================================================================== */

(function () {
  "use strict";

  var SITE = window.SITE || {};

  /* Projects are ordered by category (window.CATEGORIES order, then the order
     they appear in projects.js). Every index number, the sidebar, the home
     ledger and the prev/next pager follow this one ordering. */
  var CATEGORIES = (window.CATEGORIES || []).slice();
  /* `hidden: true` takes a project off the site for visitors (menus, home,
     pager); draft mode still shows it. Read early, before DRAFT below. */
  var SHOW_HIDDEN = (function () {
    try {
      var m = /[?&]draft=([01])/.exec(location.search);
      return m ? m[1] === "1" : localStorage.getItem("swl-draft") === "1";
    } catch (e) { return false; }
  })();
  /* Which side of the portfolio is showing: ?track=<id> in the URL, else the
     last one picked, else the first. A project page always opens on a track
     that contains it. */
  var SIDES = window.SIDES || [];
  function inTrack(p, t) { return !t || t.categories.indexOf(p.category) !== -1 || p.alsoIn === t.id; }
  var TRACK = (function () {
    var find = function (id) { return SIDES.filter(function (t) { return t.id === id; })[0]; };
    var t = null;
    try {
      var m = /[?&]track=([\w-]+)/.exec(location.search);
      t = (m && find(m[1])) || find(localStorage.getItem("swl-track"));
    } catch (e) {}
    t = t || SIDES.filter(function (x) { return x.default; })[0] || SIDES[0] || null;
    var slug = document.body.getAttribute("data-slug");
    var here = slug && (window.PROJECTS || []).filter(function (p) { return p.slug === slug; })[0];
    if (here && !inTrack(here, t)) t = SIDES.filter(function (x) { return inTrack(here, x); })[0] || t;
    if (t) {
      document.body.setAttribute("data-track", t.id);
      try { localStorage.setItem("swl-track", t.id); } catch (e) {}
    }
    return t;
  })();
  var GROUPS = groupProjects((window.PROJECTS || []).filter(function (p) { return (SHOW_HIDDEN || !p.hidden) && inTrack(p, TRACK); }),
    CATEGORIES.filter(function (c) { return !TRACK || TRACK.categories.indexOf(c) !== -1 || (window.PROJECTS || []).some(function (p) { return catOf(p) === c && p.alsoIn === TRACK.id; }); }));
  var PROJECTS = [].concat.apply([], GROUPS.map(function (g) { return g.projects; }));

  /* Songs are not projects: they live on music.html, and the Music category
     in the header lists them instead of projects. */
  var SONGS = (window.SONGS || []).filter(function (s) { return s && s.url && !/TODO/.test(s.url); });
  var COMEDY = (window.COMEDY || []).filter(function (c) { return c && c.url && !/TODO/.test(c.url); });

  /* Music and Comedy are not projects: each has its own page, and its
     column in the header lists that page's items instead of projects. */
  GROUPS.forEach(function (g) {
    g.page = null; g.items = [];
    if (/^music$/i.test(g.name)) {
      g.page = "music";
      g.items = SONGS.map(function (sg) { return { title: songTitle(sg), id: songId(sg) }; });
    } else if (/^comedy$/i.test(g.name)) {
      g.page = "comedy";
      g.items = COMEDY.map(function (c, i) { return { title: clipTitle(c, i), id: clipId(c, i) }; });
    }
  });

  /* A link, understood: a YouTube video or Short, or anything else. */
  function parseVideo(u) {
    var m = String(u).match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
    if (m) return { kind: "youtube", id: m[1], short: /\/shorts\//.test(u) };
    var host = "";
    try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (e) {}
    var names = { "tiktok.com": "TikTok", "instagram.com": "Instagram", "x.com": "X", "twitter.com": "X",
                  "vimeo.com": "Vimeo", "facebook.com": "Facebook", "twitch.tv": "Twitch", "snapchat.com": "Snapchat" };
    var name = host;
    Object.keys(names).forEach(function (k) { if (host === k || host.slice(-(k.length + 1)) === "." + k) name = names[k]; });
    return { kind: "link", host: host, name: name || "the link" };
  }
  function clipTitle(c, i) { return c.title || "Video " + (i + 1); }
  function clipId(c, i) { return "clip-" + slugify(clipTitle(c, i)); }
  function songTitle(s) {
    if (s.title) return s.title;
    var tail = String(s.url).split("?")[0].replace(/\/+$/, "").split("/").pop() || "Untitled";
    tail = tail.replace(/[-_]+/g, " ");
    return tail.charAt(0).toUpperCase() + tail.slice(1);
  }
  function songId(s) { return "song-" + slugify(songTitle(s)); }

  /* The heading a project sits under on the current side (see alsoAs). */
  function catOf(p) { return p.alsoAs && TRACK && p.alsoIn === TRACK.id ? p.alsoAs : p.category; }

  function groupProjects(list, cats) {
    var groups = cats.map(function (c) { return { name: c, projects: [] }; });
    var other = { name: "Other", projects: [] };
    list.forEach(function (p) {
      var g = null;
      var cat = catOf(p);
      for (var i = 0; i < groups.length; i++) if (groups[i].name === cat) { g = groups[i]; break; }
      (g || other).projects.push(p);
    });
    if (other.projects.length) groups.push(other);
    return groups;
  }

  /* Path prefix so the same markup works from / and from /projects/.
     Set with <body data-base="../"> on project pages. */
  var BASE = document.body.getAttribute("data-base") || "";

  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --- helpers ----------------------------------------------------------- */

  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* --- draft mode --------------------------------------------------------
     The owner sees every TODO chip, every empty category and every not-ready
     section; a visitor never does. Turn it on with ?draft=1 in the URL (it is
     remembered for this browser) and off with ?draft=0.
     ----------------------------------------------------------------------- */
  var DRAFT = (function () {
    try {
      var m = /[?&]draft=([01])/.exec(location.search);
      if (m) localStorage.setItem("swl-draft", m[1]);
      return localStorage.getItem("swl-draft") === "1";
    } catch (e) { return false; }
  })();

  function isTodo(v) {
    return typeof v === "string" && v.trim().indexOf("TODO") === 0;
  }

  /* Owner: an accent chip. Visitor: a quiet dash. */
  function val(v) {
    if (!isTodo(v)) return esc(v);
    return DRAFT ? '<span class="todo">' + esc(v) + "</span>" : '<span class="unset">\u2014</span>';
  }

  /* Whether a TODO-valued thing should exist at all for the current viewer. */
  function keep(v) { return DRAFT || !isTodo(v); }
  /* Plain text that may still be a TODO: the owner sees it, a visitor gets nothing. */
  function plain(v) { return v && keep(v) ? String(v) : ""; }

  function url(path) {
    if (!path) return "";
    return /^(https?:)?\/\/|^mailto:|^#/.test(path) ? path : BASE + path;
  }

  function projectHref(slug) {
    return BASE + "projects/" + slug + ".html";
  }

  function num(i) {
    return (i + 1 < 10 ? "0" : "") + (i + 1);
  }

  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function indexOfSlug(slug) {
    for (var i = 0; i < PROJECTS.length; i++) {
      if (PROJECTS[i].slug === slug) return i;
    }
    return -1;
  }

  /* The wordmark is a small toy: each letter can be clicked to recolour it.
     The letters are presentational; the accessible name is the plain text. */
  function wordmark(name) {
    var letters = String(name || "").split("").map(function (ch, i) {
      return ch === " "
        ? '<span class="mark__gap"> </span>'
        : '<span class="mark__letter" data-letter="' + i + '">' + esc(ch) + "</span>";
    }).join("");
    return (
      '<span class="mark" data-mark>' +
        '<span class="visually-hidden">' + esc(name || "") + "</span>" +
        '<span aria-hidden="true">' + letters + "</span>" +
      "</span>"
    );
  }

  /* Authored transport icons — one geometry, one 16-unit grid. */
  var ICON = {
    play:  '<svg class="icon-play"  viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 1.5v13L14 8z"/></svg>',
    pause: '<svg class="icon-pause" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5h3.6v13H3zM9.4 1.5H13v13H9.4z"/></svg>',
    prev:  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 1.5h2.2v13H2zM14 1.5v13L5.2 8z"/></svg>',
    next:  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M11.8 1.5H14v13h-2.2zM2 1.5v13L10.8 8z"/></svg>'
  };

  /* --- navigation -------------------------------------------------------- */

  function navList(currentSlug) {
    return GROUPS.filter(function (g) { return g.projects.length || DRAFT; }).map(function (g) {
      var items = g.projects.map(function (p) {
        var current = p.slug === currentSlug ? ' aria-current="page"' : "";
        return (
          '<li class="nav__item"><a href="' + esc(projectHref(p.slug)) + '"' + current + ">" +
          "<span>" + esc(p.title) + "</span>" +
          "</a></li>"
        );
      }).join("");

      return (
        '<li class="nav__group">' +
          '<span class="t-label nav__heading">' + esc(g.name) + "</span>" +
          (items
            ? "<ul>" + items + "</ul>"
            : '<span class="nav__empty"><span class="todo">TODO</span> add projects</span>') +
        "</li>"
      );
    }).join("");
  }

  function linkList(only) {
    var links = (SITE.links || []).filter(function (l) {
      return l && l.url && (DRAFT || !/TODO/.test(l.url)) && (!only || only.indexOf(l.label) !== -1);
    });
    return links.map(function (l) {
      var external = /^https?:/.test(l.url);
      var todo = /TODO/.test(l.url);
      var attrs = external ? ' target="_blank" rel="noopener noreferrer"' : "";
      if (todo) attrs += ' title="TODO — add your real URL in projects.js"';
      return (
        "<li><a href=\"" + esc(l.url) + "\"" + attrs + ">" + esc(l.label) +
        (todo ? ' <span class="todo">TODO</span>' : "") +
        "</a></li>"
      );
    }).join("");
  }

  function slugify(str) {
    return String(str || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  /* Every category with every project, laid out as columns under the top
     row. Nothing hidden behind a hover. Empty categories only show in draft
     mode. The category name links to its group on the home page. */
  function categoryNav(currentSlug, homeHref) {
    var page = document.body.getAttribute("data-page") || "";
    return GROUPS.filter(function (g) { return g.projects.length || g.items.length || DRAFT; }).map(function (g) {
      var isCurrent = g.projects.some(function (p) { return p.slug === currentSlug; }) ||
                      (g.page && page === g.page);
      var items = g.projects.map(function (p) {
        return '<li><a href="' + esc(projectHref(p.slug)) + '"' +
          (p.slug === currentSlug ? ' aria-current="page"' : "") + ">" + esc(p.short || p.title) + "</a></li>";
      }).join("") + g.items.map(function (it) {
        return '<li><a href="' + esc(BASE + g.page + ".html#" + it.id) + '">' + esc(it.title) + "</a></li>";
      }).join("");
      var groupHref = g.page ? BASE + g.page + ".html" : homeHref + "#cat-" + slugify(g.name);
      return (
        '<div class="cats__group' + (g.projects.length + g.items.length > 4 ? " cats__group--long" : "") +
          (g.projects.length + g.items.length > 6 ? " cats__group--wide" : "") + '">' +
          '<a class="cats__name t-label" href="' + esc(groupHref) + '"' +
            (isCurrent ? ' aria-current="page"' : "") + ">" + esc(g.name) +
            (items ? "" : ' <span class="todo">TODO</span>') + "</a>" +
          (items ? '<ul class="cats__list">' + items + "</ul>" : "") +
        "</div>"
      );
    }).join("");
  }

  /* The two sides of the portfolio, as two big buttons. Plain links, so they
     work from any page and can be sent to someone. */
  function trackSwitch(homeHref) {
    if (SIDES.length < 2) return "";
    var i = 0;
    SIDES.forEach(function (t, n) { if (TRACK && TRACK.id === t.id) i = n; });
    return '<nav class="track" aria-label="Portfolio side"><div class="track__inner" style="--i:' + i + '" data-side="' + esc(TRACK ? TRACK.id : "") + '">' +
      '<span class="track__pill" aria-hidden="true"></span>' +
      SIDES.map(function (t) {
        return '<a class="track__btn track__btn--' + esc(t.id) + '" href="' + esc(homeHref + "?track=" + t.id) + '"' +
          (TRACK && TRACK.id === t.id ? ' aria-current="true"' : "") + ">" + esc(t.label) + "</a>";
      }).join("") + "</div></nav>";
  }

  /* Pressing a side: the pill slides across, the page dims, then the other
     side loads and its content rises in. Plain navigation under reduced motion. */
  function initTrackSwitch() {
    var inner = document.querySelector(".track__inner");
    if (!inner) return;
    var arrived = false;
    try { arrived = sessionStorage.getItem("swl-track-anim") === "1"; sessionStorage.removeItem("swl-track-anim"); } catch (e) {}
    if (arrived && !reduceMotion) {
      document.body.classList.add("track-in");
      setTimeout(function () { document.body.classList.remove("track-in"); }, 450);
    }
    if (reduceMotion) return;
    inner.addEventListener("click", function (e) {
      var a = e.target.closest(".track__btn");
      if (!a || a.getAttribute("aria-current") || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      var btns = [].slice.call(inner.querySelectorAll(".track__btn"));
      btns.forEach(function (b) { b.removeAttribute("aria-current"); });
      a.setAttribute("aria-current", "true");
      inner.style.setProperty("--i", btns.indexOf(a));
      inner.setAttribute("data-side", (a.className.match(/track__btn--([\w-]+)/) || [])[1] || "");
      document.body.classList.add("track-out");
      try { sessionStorage.setItem("swl-track-anim", "1"); } catch (e2) {}
      setTimeout(function () { location.href = a.href; }, 220);
    });
  }

  function buildNav() {
    var mount = document.getElementById("nav");
    if (!mount) return;

    var currentSlug = document.body.getAttribute("data-slug") || "";
    var page = document.body.getAttribute("data-page") || "";
    var homeHref = BASE + "index.html";
    var onHome = !currentSlug && !page;

    mount.outerHTML =
      '<header class="top">' +
        '<div class="top__inner">' +
          /* The wordmark is the letter toy, not a link: Home is the way home. */
          '<span class="top__brand">' + wordmark(SITE.name) + "</span>" +
          '<nav class="top__nav" aria-label="Site">' +
            '<a href="' + esc(homeHref) + '"' + (onHome ? ' aria-current="page"' : "") + ">Home</a>" +
            '<a href="' + esc(BASE + "bio.html") + '"' + (page === "bio" ? ' aria-current="page"' : "") + ">Bio</a>" +
            ((COMEDY.length || DRAFT) && GROUPS.some(function (g) { return g.page === "comedy"; }) ? '<a href="' + esc(BASE + "comedy.html") + '"' + (page === "comedy" ? ' aria-current="page"' : "") + ">Comedy</a>" : "") +
            (linkList() ? '<a href="' + esc(BASE + "contact.html") + '"' + (page === "contact" ? ' aria-current="page"' : "") + ">Contact</a>" : "") +
          "</nav>" +
          '<ul class="top__links">' + linkList(SITE.primaryLinks || ["Email", "LinkedIn"]) + "</ul>" +
          themeSwitch() +
        "</div>" +
        trackSwitch(homeHref) +
        '<nav class="cats" aria-label="Projects"><div class="cats__inner">' +
          categoryNav(currentSlug, homeHref) +
        "</div></nav>" +
      "</header>";

    /* The music player lives in a bar directly under the header, inside the
       same sticky block, so it stays at the top of the screen. */
    var dock = document.createElement("div");
    dock.className = "dock"; dock.id = "dock";
    dock.innerHTML = '<div class="dock__inner"><div id="player"></div></div>';
    document.querySelector(".top").appendChild(dock);
  }

  /* --- footer ------------------------------------------------------------ */

  function buildFooter() {
    var mount = document.getElementById("footer");
    if (!mount) return;

    mount.outerHTML =
      '<footer class="footer">' +
        '<div class="footer__inner">' +
          '<span class="footer__meta">© ' + new Date().getFullYear() + " " + esc(SITE.name || "") +
            " · " + esc(SITE.location || "") +
            ' · <span class="t-data" data-local-time></span> local</span>' +
          '<ul class="footer__links">' + linkList() + "</ul>" +
        "</div>" +
      "</footer>";
  }

  /* --- home page: closing contact block ---------------------------------- */

  function buildContact() {
    var mount = document.querySelector("[data-contact]");
    if (!mount) return;
    /* No reachable link yet? Then no ask. A "let's talk" with nothing to
       click is worse than ending on the work. */
    if (!linkList()) { mount.remove(); return; }
    var avail = SITE.availability && keep(SITE.availability) ? '<p class="t-lead contact__avail">' + val(SITE.availability) + "</p>" : "";
    mount.innerHTML =
      '<div class="aside-grid">' +
        '<h2 class="t-label">Contact</h2>' +
        "<div>" +
          (SITE.contactLine ? '<p class="t-h2 contact__line">' + esc(SITE.contactLine) + "</p>" : "") +
          avail +
          '<ul class="contact__links">' + linkList() + "</ul>" +
        "</div>" +
      "</div>";
  }

  /* --- home page: the project ledger -------------------------------------
     Each entry is a document band: an index rule, the render at full column
     width, then the title and its datasheet rail.
     ----------------------------------------------------------------------- */

  function specRow(label, value) {
    if (!value || !keep(value)) return "";   /* visitors get no row rather than an empty dash */
    return (
      '<div class="entry__spec t-data">' +
        "<dt>" + esc(label) + "</dt>" +
        "<dd>" + val(value) + "</dd>" +
      "</div>"
    );
  }

  function buildHomeList() {
    var mount = document.querySelector("[data-project-list]");
    if (!mount) return;

    var count = document.querySelector("[data-project-count]");
    if (count) {
      var words = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
      var n = PROJECTS.length;
      count.textContent = (words[n - 1] || String(n)) + (n === 1 ? " project" : " projects");
    }
    var yearNote = document.querySelector("[data-year-range]");
    if (yearNote && !DRAFT) yearNote.remove();

    var shown = GROUPS.filter(function (g) { return g.projects.length || DRAFT; });

    var i = 0;
    mount.innerHTML = shown.map(function (g) {
      var entries = g.projects.map(function (p) { return entry(p, i++); }).join("");
      return (
        '<section class="work__group" id="cat-' + slugify(g.name) + '" aria-label="' + esc(g.name) + '">' +
          '<h3 class="work__group-name t-label">' + esc(g.name) +
            (g.projects.length ? "" : ' <span class="todo">TODO — add projects</span>') +
          "</h3>" +
          entries +
        "</section>"
      );
    }).join("");
  }

  function entry(p, i) {
      return (
        '<a class="entry" href="' + esc(projectHref(p.slug)) + '">' +

          '<div class="entry__rule">' +
            '<span class="entry__year">' + (keep(p.year) ? val(p.year) : "") + "</span>" +
          "</div>" +

          /* A project with a title card shows the card; the card carries its title and line. */
          (p.cover
            ? '<div class="entry__cover">' + coverHtml(p, { tag: "h3", lazy: true }) + "</div>"
            : '<div class="entry__media"' + (reduceMotion ? "" : ' data-wipe=""') + ">" +
                '<img src="' + esc(url(p.thumb)) + '" alt="" loading="lazy" decoding="async">' +
              "</div>") +

          '<div class="entry__body">' +
            "<div>" +
              (p.cover ? "" :
                '<h3 class="entry__title">' + esc(p.title) + "</h3>" +
                (plain(p.tagline) ? '<p class="t-lead entry__tagline">' + esc(plain(p.tagline)) + "</p>" : "")) +
              (plain(p.summary) ? '<p class="t-body entry__summary">' + esc(plain(p.summary)) + "</p>" : "") +
              '<span class="entry__cta">View project ' +
                '<span class="entry__arrow" aria-hidden="true">→</span></span>' +
            "</div>" +

            '<dl class="entry__specs">' +
              specRow("Role", p.role) +
              specRow("Platform", p.platform) +
              specRow("Team", p.teamSize) +
              specRow("Length", p.length) +
              specRow("Engine", p.engine) +
            "</dl>" +
          "</div>" +

        "</a>"
      );
  }

  /* --- project page ------------------------------------------------------ */

  /* A playable project: the game itself is the hero. The markup here is what
     assets/js/cubois-escape.js looks for; the script is injected after the page
     is built so it only ever loads on this one page. */
  function gameFigure() {
    function ic(d, extra) { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (extra || "") + '<path d="' + d + '"/></svg>'; }
    function stat(label, attr, v) { return '<span><span>' + label + '</span> <span ' + attr + '>' + v + '</span></span>'; }
    function field(label, attr) { return '<div><dt>' + label + '</dt><dd ' + attr + '>0 m</dd></div>'; }
    function nav(attr, label, d) { return '<button type="button" class="bl__nav" ' + attr + ' aria-label="' + label + '" title="' + label + '">' + ic(d) + '</button>'; }
    var cube = "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9";
    return (
/* Laid out like Blender's window: a top bar, the 3D viewport with its tool
   shelf and axis gizmo, an outliner and a properties editor (the shop) on the
   right, and a status bar with the controls. Nothing in it is for show: every
   button works and every figure is live. */
'<figure class="sim sim--page" data-sim><div class="bl">' +
  '<div class="bl__top">' +
    '<span class="bl__app">' + ic(cube) + '<b>Cuboi’s Escape</b></span>' +
    '<span class="bl__tabs" data-sim-tabs aria-hidden="true"></span>' +
    '<span class="bl__wallet" title="Wallet"><span class="shop__coin" aria-hidden="true"></span><span class="bl__sr">Wallet: </span><span data-sim-wallet>0</span></span>' +
    '<button type="button" class="bl__btn sim__btn--mute" data-sim-mute aria-pressed="false" aria-label="Mute sound" title="Mute sound (M)">' +
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" stroke-width="1.5"/>' +
      '<path class="sim__snd-on" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' +
      '<path class="sim__snd-off" d="M16.5 9.5l5 5m0-5l-5 5"/></svg></button>' +
    '<button type="button" class="bl__btn bl__btn--shop" data-sim-shop-toggle aria-expanded="false">Shop</button>' +
  '</div>' +
  '<div class="sim__screen">' +
    '<canvas class="sim__canvas" width="640" height="640" tabindex="0" ' +
      'role="img" aria-label="A small 3D level drawn as in a Blender viewport: a cube at rest on a pad, terrain blocks and spinning coins. Drag to pull back a sling and release to launch the cube. With focus: arrow keys orbit the camera, space jumps, R resets."></canvas>' +
    '<div class="bl__tools" role="group" aria-label="Tools">' +
      '<button type="button" class="bl__tool" data-sim-jump aria-label="Jump" title="Jump (Space)">' + ic("M12 15V4M7 9l5-5 5 5M5 20h14") + '</button>' +
      '<button type="button" class="bl__tool" data-sim-reset aria-label="Reset cube" title="Reset cube (R)">' + ic("M4 5v5h5M4.6 10A8 8 0 1 1 4 14") + '</button>' +
    '</div>' +
    '<div class="bl__info">' +
      '<b>User Perspective</b>' +
      '<b>Level <span data-sim-level>1</span> | Cuboi</b>' +
      '<div class="bl__stats">' +
        stat("Coins", "data-sim-coins", "0 / 6") + stat("Shots", "data-sim-shots", "0") +
        stat("Speed", "data-sim-v", "0.0 m/s") + stat("FPS", "data-sim-ms", "—") +
      '</div>' +
    '</div>' +
    '<div class="bl__view" role="group" aria-label="Camera">' +
      '<canvas class="bl__gizmo" data-sim-gizmo width="160" height="160" aria-hidden="true" title="Drag to orbit, click an axis to look along it"></canvas>' +
      nav('data-sim-orbit="-1"', "Orbit left", "M9 6l-6 6 6 6M3 12h18") + nav('data-sim-orbit="1"', "Orbit right", "M15 6l6 6-6 6M21 12H3") +
      nav('data-sim-tilt="1"', "Tilt up", "M6 9l6-6 6 6M12 3v18") + nav('data-sim-tilt="-1"', "Tilt down", "M6 15l6 6 6-6M12 21V3") +
    '</div>' +
  '</div>' +
  '<div class="bl__side">' +
    '<div class="bl__outliner">' +
      '<div class="bl__row">' + ic("M4 5h16v4H4zM6 9v10h12V9M10 13h4") + '<span>Scene Collection</span></div>' +
      '<div class="bl__row bl__row--in is-on">' + ic(cube) + '<span>Cuboi</span><i data-sim-state>Ready</i></div>' +
      '<div class="bl__row bl__row--in bl__row--coin">' + ic("M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v8") + '<span>Coins</span><i data-sim-coins2>0 / 6</i></div>' +
      '<div class="bl__row bl__row--in bl__row--gem" data-sim-gemrow hidden>' + ic("M12 3l7 9-7 9-7-9zM5 12h14") + '<span>Gem</span><i data-sim-gem>+5</i></div>' +
    '</div>' +
    '<div class="bl__props">' +
      '<details class="bl__panel bl__panel--xyz" open><summary>Transform</summary><dl>' +
        field("Location X", "data-sim-x") + field("Y", "data-sim-y") + field("Z", "data-sim-z") +
      '</dl></details>' +
      '<div class="shop" data-sim-shop hidden></div>' +
    '</div>' +
  '</div>' +
  '<p class="sim__hint bl__status"><span><b>Drag</b> Sling</span><span class="bl__keys"><b>Space</b> Jump</span><span><b>Tap</b> Jump in the air</span><span class="bl__keys"><b>Right-drag</b> Orbit</span><span class="bl__keys"><b>R</b> Reset</span><span class="bl__keys"><b>M</b> Mute</span><span>One extra jump and sling per flight</span></p>' +
'</div></figure>'
    );
  }
  function loadGame(p) {
    if (!p.game) return;
    var s = document.createElement("script");
    s.src = url("assets/js/" + p.game + ".js");
    s.defer = true;
    document.body.appendChild(s);
  }

  function heroMedia(p) {
    if (p.game) return gameFigure();
    var h = p.hero || {};
    if (h.type === "video" && h.src && !isTodo(h.src)) {
      /* hero: { sound: true } is a video to watch, not a clip: it has sound and
         controls, and only plays when the visitor presses play. */
      if (h.sound) {
        return (
          '<video controls playsinline preload="metadata"' +
          ' poster="' + esc(url(h.poster)) + '" aria-label="' + esc(plain(h.alt)) + '">' +
          '<source src="' + esc(url(h.src)) + '" type="video/mp4">' +
          "</video>"
        );
      }
      return (
        /* data-clip: played by initClips while on screen, and left on its poster
           under reduced motion, like the gallery clips. */
        '<video data-clip muted loop playsinline preload="metadata" disablepictureinpicture' +
        ' poster="' + esc(url(h.poster)) + '" aria-label="' + esc(plain(h.alt)) + '">' +
        '<source src="' + esc(url(h.src)) + '" type="video/mp4">' +
        "</video>"
      );
    }
    return (
      '<img src="' + esc(url(h.src)) + '" alt="' + esc(plain(h.alt)) +
      '" fetchpriority="high" decoding="async">'
    );
  }

  function datasheetRow(label, valueHtml, wide) {
    return (
      '<div class="datasheet__row' + (wide ? " datasheet__row--wide" : "") + '">' +
        '<dt class="t-label">' + esc(label) + "</dt>" +
        "<dd>" + valueHtml + "</dd>" +
      "</div>"
    );
  }

  /* ArtStation links also sit under the tagline, where they are seen first. */
  function heroLinks(p) {
    var as = (p.links || []).filter(function (l) { return l && l.url && !isTodo(l.url) && /artstation\.com/.test(l.url); });
    if (!as.length) return "";
    return '<p class="phero__links">' + as.map(function (l) {
      var label = /^on artstation$/i.test(l.label || "") ? "View on ArtStation" : (l.label || "ArtStation").replace(/ on ArtStation$/i, "") + " on ArtStation";
      return '<a class="song__link" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(label) + " ↗</a>";
    }).join("") + "</p>";
  }

  /* Optional `links: [{ label, url }]` on a project: a shop, a team site, a store page. */
  function linkRow(p) {
    var links = (p.links || []).filter(function (l) { return l && l.url && keep(l.url); });
    if (!links.length) return "";
    return datasheetRow("Links",
      links.map(function (l) {
        return isTodo(l.url)
          ? '<span class="todo">' + esc(l.label || l.url) + "</span>"
          : '<a class="song__link datasheet__link" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
              esc(l.label || l.url) + " ↗</a>";
      }).join(" "), true);
  }

  /* Summary and datasheet. Left out entirely while both are still empty for visitors. */
  function overview(p) {
    var ds = datasheet(p);
    var hasRows = ds.indexOf("datasheet__row") !== -1;
    if (!plain(p.summary) && !hasRows) return "";
    return (
      '<section class="section" id="overview">' +
        (plain(p.summary) ? '<p class="t-lead measure">' + esc(plain(p.summary)) + "</p>" : "") +
        (hasRows ? '<div style="margin-top:clamp(2.5rem,6vw,4rem)">' + ds + "</div>" : "") +
      "</section>"
    );
  }

  /* A datasheet row for a single value; left out for visitors while it is TODO. */
  function fact(label, v) { return v && keep(v) ? datasheetRow(label, val(v)) : ""; }

  function datasheet(p) {
    var shownContributions = (p.contributions || []).filter(keep);
    var contributions = shownContributions.length
      ? datasheetRow("Contributions",
          '<ul class="datasheet__list">' +
          shownContributions.map(function (c) { return "<li>" + val(c) + "</li>"; }).join("") +
          "</ul>", true)
      : "";

    var tools = [p.engine].concat(p.tools || []).filter(Boolean).filter(keep);
    var toolChips = !tools.length ? "" : datasheetRow("Engine & tools",
      '<div class="chips">' +
      tools.map(function (t) {
        return isTodo(t)
          ? '<span class="todo">' + esc(t) + "</span>"
          : '<span class="chip">' + esc(t) + "</span>";
      }).join("") +
      "</div>", true);

    /* Optional performance / scale figures — the numbers a technical artist
       is actually judged on. Rendered as a mono table. */
    var metrics = "";
    var shownMetrics = (p.metrics || []).filter(function (m) { return keep(m.value); });
    if (shownMetrics.length) {
      metrics = datasheetRow("Metrics",
        '<dl class="metrics">' +
        shownMetrics.map(function (m) {
          return '<div class="metrics__item"><dt>' + esc(m.label) + "</dt><dd>" + val(m.value) + "</dd></div>";
        }).join("") +
        "</dl>", true);
    }

    return (
      '<dl class="datasheet">' +
        fact("Role", p.role) +
        fact("Year", p.year) +
        fact("Platform", p.platform) +
        fact("Team size", p.teamSize) +
        fact("Project length", p.length) +
        contributions +
        toolChips +
        linkRow(p) +
        metrics +
      "</dl>"
    );
  }

  /* Light syntax colouring for shader / script snippets. Escapes first, then
     marks comments, strings, numbers and a small keyword set. Deliberately
     small: readable code, not an IDE. */
  var CODE_KEYWORDS = /\b(float|int|uint|bool|void|vec[234]|ivec[234]|mat[234]|float[234](?:x[234])?|half[234]?|sampler2D|samplerCube|Texture2D|SamplerState|uniform|varying|attribute|in|out|inout|const|return|if|else|for|while|break|continue|discard|struct|layout|precision|highp|mediump|lowp|function|var|let|new|this|class|import|export|static|public|private|override|virtual|struct|enum|switch|case|default|true|false|null|nullptr|UPROPERTY|UFUNCTION|UCLASS|TEXT)\b/g;

  function highlight(code) {
    /* One pass, one alternation, so inserted markup is never rescanned.
       Runs on escaped text, hence &quot; for double quotes. */
    var src = esc(code);
    var re = new RegExp(
      "(\\/\\/.*$|\\/\\*[\\s\\S]*?\\*\\/)" +                            /* 1 comment */
      "|(&quot;(?:(?!&quot;)[\\s\\S])*&quot;|'(?:[^'\\\\]|\\\\.)*')" +    /* 2 string  */
      "|(\\b\\d+\\.?\\d*(?:[eE][-+]?\\d+)?[fu]?\\b)" +                     /* 3 number  */
      "|(\\b(?:" + CODE_KEYWORDS.source.slice(3, -3) + ")\\b)",                     /* 4 keyword */
      "gm"
    );
    return src.replace(re, function (m, cm, st, nu, kw) {
      var cls = cm ? "c-cm" : st ? "c-st" : nu ? "c-nu" : "c-kw";
      return '<span class="' + cls + '">' + m + "</span>";
    });
  }

  function codeBlock(item) {
    var lang = item.lang ? String(item.lang) : "";
    return (
      '<figure class="code">' +
        '<div class="code__bar"><span class="t-label">' + esc(lang || "code") + "</span>" +
          (item.file ? '<span class="t-data code__file">' + esc(item.file) + "</span>" : "") +
        "</div>" +
        '<pre class="code__pre" tabindex="0"><code>' + highlight(String(item.code || "")) + "</code></pre>" +
        (plain(item.caption) ? '<figcaption class="code__caption">' + val(item.caption) + "</figcaption>" : "") +
      "</figure>"
    );
  }

  function breakdown(p) {
    if (!p.breakdown || !p.breakdown.length) return "";
    if (!DRAFT && !p.breakdown.some(function (b) {
      return (b.body || []).some(function (t) { return typeof t === "object" || !isTodo(t); });
    })) return "";

    var blocks = p.breakdown.filter(function (b) {
      return DRAFT || (b.body || []).some(function (t) { return typeof t === "object" || !isTodo(t); });
    }).map(function (b) {
      var paras = (b.body || []).filter(function (t) { return typeof t === "object" || keep(t); }).map(function (t) {
        if (t && typeof t === "object" && t.code !== undefined) {
          /* a code sample still marked TODO (file name, or the code itself) is draft-only */
          var unfinished = isTodo(t.file) || /^\s*(\/\/|#|--|\/\*)\s*TODO/.test(String(t.code));
          return unfinished && !DRAFT ? "" : codeBlock(t);
        }
        return "<p>" + val(t) + "</p>";
      }).join("");
      return (
        '<div class="breakdown__block">' +
          '<div class="aside-grid">' +
            '<h3 class="t-h3">' + val(b.heading) + "</h3>" +
            '<div class="breakdown__body t-body">' + paras + "</div>" +
          "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<section class="section" id="breakdown">' +
        '<h2 class="t-h2">Breakdown</h2>' +
        '<div style="margin-top:clamp(2.25rem,5vw,3.5rem)">' + blocks + "</div>" +
      "</section>"
    );
  }

  /* A ready poster is a button. A not-ready one is a plain element, so the
     TODO note inside it is still read by assistive tech (disabled buttons
     are skipped entirely). */
  function posterOpen(ready, label) {
    return ready
      ? '<button class="embed__poster" type="button" aria-label="' + esc(label) + '">'
      : '<div class="embed__poster embed__poster--inert">';
  }
  function posterClose(ready) { return ready ? "</button>" : "</div>"; }

  /* demo: { top: true } puts the program itself where the hero image would be. */
  function demoTop(p) {
    return !!(p.demo && p.demo.top && (DRAFT || (p.demo.url && !isTodo(p.demo.url))));
  }

  function demoEmbed(p, eager) {
    var d = p.demo;
    var ready = d.url && !isTodo(d.url);
    var scrim = ready
      ? '<span class="embed__button">Launch live demo</span>'
      : '<span class="todo">TODO — add the demo URL in projects.js</span>';

    return (
      '<div class="embed" data-embed="iframe" data-src="' + esc(ready ? url(d.url) : "") + '">' +
        posterOpen(ready, "Launch the live demo") +
          '<img src="' + esc(url(d.poster)) + '" alt="" ' + (eager ? 'fetchpriority="high"' : 'loading="lazy"') + ' decoding="async">' +
          '<span class="embed__scrim">' +
            scrim +
            '<span class="embed__note">' + esc(plain(d.note)) +
              " Nothing loads until you click, so the demo never slows this page down.</span>" +
          "</span>" +
        posterClose(ready) +
      "</div>" +
      /* A demo hosted elsewhere also gets a plain link: it is nicer full screen and with the mic. */
      (ready && /^https?:/.test(d.url)
        ? '<a class="song__link embed__open" href="' + esc(d.url) + '" target="_blank" rel="noopener">Open it in its own tab ↗</a>'
        : "")
    );
  }

  function demoSection(p) {
    if (!p.demo || demoTop(p)) return "";
    var d = p.demo;
    if (!(d.url && !isTodo(d.url)) && !DRAFT) return "";
    return (
      '<section class="section" id="demo">' +
        '<h2 class="t-h2">Run it in your browser</h2>' +
        demoEmbed(p, false) +
      "</section>"
    );
  }

  /* Further videos: `videos: [{ youtubeId, title, poster, chapters }]`, two
     across, each click-to-load like the main one. `chapters: [{ at: "5:20",
     label }]` adds links under the title that start the video at that time. */
  function chaptersHtml(v) {
    if (!v.chapters || !v.chapters.length) return "";
    return '<span class="videos__chapters">' + v.chapters.map(function (c) {
      return '<button type="button" class="videos__chapter" data-start="' + toSeconds(c.at) + '">' +
        '<span class="videos__at">' + esc(c.at) + "</span> " + esc(c.label) + "</button>";
    }).join("") + "</span>";
  }
  function toSeconds(t) {
    return String(t).split(":").reduce(function (s, n) { return s * 60 + (parseInt(n, 10) || 0); }, 0);
  }
  function moreVideosSection(p) {
    var vids = (p.videos || []).filter(function (v) { return !v.top && v.youtubeId && !isTodo(v.youtubeId); });
    if (!vids.length) return "";
    return (
      '<section class="section" id="videos">' +
        '<h2 class="t-h2">More videos</h2>' +
        '<div class="videos">' +
          vids.map(function (v) {
            return (
              '<figure class="videos__item">' +
                '<div class="embed" data-embed="youtube" data-id="' + esc(v.youtubeId) + '">' +
                  posterOpen(true, "Play " + (v.title || "the video")) +
                    '<img src="' + esc(url(v.poster || ("https://i.ytimg.com/vi/" + v.youtubeId + "/hqdefault.jpg"))) + '" alt="" loading="lazy" decoding="async">' +
                    '<span class="embed__scrim"><span class="embed__button"><span class="embed__play" aria-hidden="true"></span>Play video</span></span>' +
                  posterClose(true) +
                "</div>" +
                (v.title || (v.chapters && v.chapters.length)
                  ? '<figcaption class="videos__title">' + esc(v.title || "") +
                      chaptersHtml(v) +
                    "</figcaption>"
                  : "") +
              "</figure>"
            );
          }).join("") +
        "</div>" +
      "</section>"
    );
  }

  /* video: { hero: true } puts the video itself where the hero image would be. */
  function videoHero(p) {
    return !!(p.video && p.video.hero && p.video.youtubeId && !isTodo(p.video.youtubeId));
  }
  function videoEmbed(v) {
    return (
      '<div class="embed" data-embed="youtube" data-id="' + esc(v.youtubeId) + '"' +
        (v.start ? ' data-start="' + toSeconds(v.start) + '"' : "") + ">" +
        posterOpen(true, "Play the video") +
          '<img src="' + esc(url(v.poster)) + '" alt="" fetchpriority="high" decoding="async">' +
          '<span class="embed__scrim"><span class="embed__button"><span class="embed__play" aria-hidden="true"></span>Play video</span>' +
            '<span class="embed__note">Nothing is requested from YouTube until you press play.</span></span>' +
        posterClose(true) +
      "</div>"
    );
  }

  /* An entry in `videos` with top: true is shown full width, like the main
     video, right after it instead of in "More videos". */
  function topVideosSection(p) {
    return (p.videos || []).filter(function (v) { return v.top && v.youtubeId && !isTodo(v.youtubeId); })
      .map(function (v) { return videoSection({ video: v }, "video-" + v.youtubeId); }).join("");
  }

  function videoSection(p, sectionId) {
    if (!p.video) return "";
    var v = p.video;
    var ready = v.youtubeId && !isTodo(v.youtubeId);
    if (!ready && !DRAFT) return "";

    var scrim = ready
      ? '<span class="embed__button"><span class="embed__play" aria-hidden="true"></span>Play video</span>'
      : '<span class="todo">TODO — add the YouTube video ID in projects.js</span>';

    return (
      '<section class="section" id="' + esc(sectionId || "video") + '">' +
        '<h2 class="t-h2">' + val(v.title || "Watch it in motion") + "</h2>" +
        '<div class="embed" data-embed="youtube" data-id="' + esc(ready ? v.youtubeId : "") + '"' +
          (v.start ? ' data-start="' + toSeconds(v.start) + '"' : "") + ">" +   /* start: "5:20" plays from there */
          posterOpen(ready, "Play the video") +
            '<img src="' + esc(url(v.poster)) + '" alt="" loading="lazy" decoding="async">' +
            '<span class="embed__scrim">' +
              scrim +
              '<span class="embed__note">Nothing is requested from YouTube until you press play.</span>' +
            "</span>" +
          posterClose(ready) +
        "</div>" +
        (chaptersHtml(v) ? '<div class="videos__title">' + chaptersHtml(v) + "</div>" : "") +
      "</section>"
    );
  }

  /* Before / after comparison. A range input does the work, so it is
     draggable, keyboard-operable and announced as a slider for free. */
  function compareSection(p) {
    /* A pair is shown once both images are real; the owner sees what is missing. */
    var pairs = (p.compare || []).filter(function (c) { return DRAFT || (keep(c.before) && keep(c.after)); });
    if (!pairs.length) return "";

    var items = pairs.map(function (c, i) {
      if (isTodo(c.before) || isTodo(c.after)) {
        return '<figure class="compare"><p class="todo">' + esc(isTodo(c.before) ? c.before : c.after) + "</p>" +
          (c.caption ? '<figcaption class="gallery__caption">' + val(c.caption) + "</figcaption>" : "") + "</figure>";
      }
      return (
        '<figure class="compare" data-compare>' +
          '<div class="compare__stage">' +
            '<img class="compare__after" src="' + esc(url(c.after)) + '" alt="' + esc(c.afterAlt || c.afterLabel || "") + '" loading="lazy" decoding="async">' +
            '<div class="compare__before"><img src="' + esc(url(c.before)) + '" alt="' + esc(c.beforeAlt || c.beforeLabel || "") + '" loading="lazy" decoding="async"></div>' +
            '<div class="compare__handle" aria-hidden="true"><span></span></div>' +
            '<span class="compare__tag compare__tag--before t-label">' + esc(c.beforeLabel || "Before") + "</span>" +
            '<span class="compare__tag compare__tag--after t-label">' + esc(c.afterLabel || "After") + "</span>" +
            '<input class="compare__range" type="range" min="0" max="100" value="50" step="0.1"' +
              ' aria-label="Reveal: ' + esc(c.beforeLabel || "before") + " versus " + esc(c.afterLabel || "after") + '">' +
          "</div>" +
          (plain(c.caption) ? '<figcaption class="gallery__caption">' + val(c.caption) + "</figcaption>" : "") +
        "</figure>"
      );
    }).join("");

    return (
      '<section class="section" id="compare">' +
        '<h2 class="t-h2">Before and after</h2>' +
        '<p class="t-lead measure" style="margin-top:1rem">Drag the handle, or use the arrow keys.</p>' +
        '<div class="compare__list">' + items + "</div>" +
      "</section>"
    );
  }

  /* Interactive 3D. A glTF/GLB is shown in Google\u2019s <model-viewer>, which is
     only fetched after the visitor clicks — the same rule as demos and video. */
  /* --- turntable ----------------------------------------------------------
     A ring of photographs shot one step at a time on a turntable, played back
     by dragging. Frames are addressed either as an explicit list or as a
     folder plus a count (01.webp, 02.webp, …). Only the first frame is in the
     markup; the rest are fetched on the first interaction, so a page with a
     36-frame lamp on it still costs one image until someone reaches for it.
     ----------------------------------------------------------------------- */

  function spinFrames(sp) {
    if (sp.frames && sp.frames.length) return sp.frames.filter(function (f) { return f && !isTodo(f); });
    if (!sp.dir || isTodo(sp.dir) || !sp.count) return [];
    var out = [], pad = sp.pad === undefined ? 2 : sp.pad, ext = sp.ext || "webp";
    for (var i = 1; i <= sp.count; i++) {
      var n = String(i);
      while (n.length < pad) n = "0" + n;
      out.push(sp.dir.replace(/\/$/, "") + "/" + n + "." + ext);
    }
    return out;
  }

  function spinSection(p) {
    if (!p.spin) return "";
    /* SVG frames are the drawn placeholders; real photographs are webp/jpg. */
    if (!DRAFT && /^svg$/i.test(p.spin.ext || "")) return "";
    var sp = p.spin, frames = spinFrames(sp);
    if (frames.length < 2) return DRAFT
      ? '<section class="section" id="turntable"><h2 class="t-h2">' + esc(sp.heading || "Turn it around") + "</h2>" +
        '<p class="notice"><span class="todo">TODO — shoot a turntable sequence into ' +
        esc(sp.dir || "assets/img/projects/&lt;slug&gt;/spin/") + ' and set spin.count</span></p></section>'
      : "";

    return (
      '<section class="section" id="turntable">' +
        '<h2 class="t-h2">' + esc(sp.heading || "Turn it around") + "</h2>" +
        '<figure class="spin" data-spin="' + esc(JSON.stringify(frames.map(url))) + '">' +
          '<div class="spin__stage">' +
            '<img class="spin__frame" src="' + esc(url(frames[0])) + '" alt="' + esc(plain(sp.alt)) +
              '" draggable="false" fetchpriority="low" decoding="async">' +
            '<span class="spin__grab" aria-hidden="true">Drag to turn</span>' +
            '<span class="spin__load" data-spin-load hidden><span class="spin__bar"><span data-spin-bar></span></span></span>' +
          "</div>" +
          '<input class="spin__range" type="range" min="0" max="' + (frames.length - 1) + '" value="0" step="1"' +
            ' aria-label="' + esc(plain(sp.alt) || "Rotation") + '" data-spin-range>' +
          '<figcaption class="spin__note">' + esc(plain(sp.note)) +
            " Drag the object, use the slider, or the arrow keys: " + frames.length +
            " views, loaded when you start turning.</figcaption>" +
        "</figure>" +
      "</section>"
    );
  }

  /* --- configurator --------------------------------------------------------
     The options are plain HTML radios, there from the start: they work with
     a keyboard, they can be chosen before the 3D is open, and they are the
     state. The 3D view (assets/js/configurator.js + Three.js) is fetched only
     when someone opens it, then follows the radios. A configuration is also
     a link: #cfg=size:m,shade:paper,… opens the page already configured.
     ----------------------------------------------------------------------- */

  function configuratorSection(p) {
    if (!p.configurator) return "";
    var c = p.configurator, ready = c.ready === true;
    if (!ready && !DRAFT) return "";
    var opts = (c.options || []).filter(function (o) { return o && o.choices && o.choices.length; });
    if (!opts.length) return "";

    var poster = c.poster ||
      (p.spin && spinFrames(p.spin)[0]) ||
      (p.hero && p.hero.src) || "";

    var fields = opts.map(function (o) {
      var def = o["default"] || o.choices[0].id;
      var choices = o.choices.map(function (ch) {
        var sw = o.kind === "colour" && ch.color
          ? '<span class="cfg__sw" style="--sw:' + esc(ch.color) + '" aria-hidden="true"></span>' : "";
        return (
          '<label class="cfg__choice' + (sw ? " cfg__choice--swatch" : "") + '">' +
            '<input type="radio" name="cfg-' + esc(o.id) + '" value="' + esc(ch.id) + '"' + (ch.id === def ? " checked" : "") + ">" +
            sw + '<span class="cfg__name">' + esc(ch.label) + "</span>" +
          "</label>"
        );
      }).join("");
      return (
        '<fieldset class="cfg__opt" data-opt="' + esc(o.id) + '">' +
          '<legend><span class="t-label">' + esc(o.label) + '</span> <span class="cfg__val" data-val></span></legend>' +
          '<div class="cfg__choices">' + choices + "</div>" +
        "</fieldset>"
      );
    }).join("");

    var seg = function (name, items) {
      return '<span class="cfg__seg" role="group" aria-label="' + esc(name) + '">' + items.map(function (it) {
        return '<button type="button" class="cfg__tool" data-' + it[0] + '="' + it[1] + '" aria-pressed="' + (it[3] ? "true" : "false") + '">' + esc(it[2]) + "</button>";
      }).join("") + "</span>";
    };

    return (
      '<section class="section" id="configure">' +
        '<h2 class="t-h2">' + esc(c.heading || "Configure it") + "</h2>" +
        (!ready ? '<p class="notice" style="margin-top:1rem"><span class="todo">TODO</span> Draft only. The options below are ' +
          'placeholders; when they are the real ones, set <code>configurator.ready: true</code> in projects.js and visitors will see this section.</p>' : "") +
        '<div class="cfg" data-cfg>' +
          '<div class="cfg__view">' +
            '<div class="cfg__stage" data-cfg-stage>' +
              '<button class="cfg__open" type="button" data-cfg-open>' +
                (poster ? '<img src="' + esc(url(poster)) + '" alt="" loading="lazy" decoding="async">' : "") +
                '<span class="cfg__openlabel"><span class="embed__button">Open the 3D configurator</span>' +
                '<span class="embed__note">Real-time 3D. Three.js and the model load only when you click.</span></span>' +
              "</button>" +
              '<span class="cfg__loading" data-cfg-loading hidden>Loading 3D…</span>' +
            "</div>" +
            '<div class="cfg__tools" data-cfg-tools hidden>' +
              seg("Time of day", [["time", "0", "Day", true], ["time", "0.55", "Evening"], ["time", "1", "Night"]]) +
              seg("Camera", [["view", "hero", "Hero", true], ["view", "front", "Front"], ["view", "top", "Top"], ["view", "detail", "Detail"]]) +
              '<span class="cfg__seg">' +
                '<button type="button" class="cfg__tool" data-spin-toggle aria-pressed="false">Turn</button>' +
                '<button type="button" class="cfg__tool" data-snap>Snapshot</button>' +
              "</span>" +
            "</div>" +
          "</div>" +
          '<form class="cfg__panel" data-cfg-form onsubmit="return false">' +
            fields +
            '<div class="cfg__foot">' +
              '<button type="button" class="cfg__tool" data-share>Copy link to this configuration</button>' +
              '<span class="cfg__status" data-status aria-live="polite"></span>' +
            "</div>" +
            (plain(c.note) ? '<p class="cfg__note">' + esc(plain(c.note)) + "</p>" : "") +
          "</form>" +
        "</div>" +
      "</section>"
    );
  }

  function initConfigurator() {
    var box = document.querySelector("[data-cfg]");
    if (!box) return;
    var slug = document.body.getAttribute("data-slug");
    var i = indexOfSlug(slug);
    if (i < 0) return;
    var c = PROJECTS[i].configurator;
    var form = box.querySelector("[data-cfg-form]");
    var stage = box.querySelector("[data-cfg-stage]");
    var openBtn = box.querySelector("[data-cfg-open]");
    var tools = box.querySelector("[data-cfg-tools]");
    var status = box.querySelector("[data-status]");
    var handle = null, opening = null;

    function read() {
      var st = {};
      (c.options || []).forEach(function (o) {
        var on = form.querySelector('input[name="cfg-' + o.id + '"]:checked');
        st[o.id] = on ? on.value : (o.choices[0] && o.choices[0].id);
      });
      return st;
    }
    function write(st) {
      Object.keys(st).forEach(function (k) {
        var r = form.querySelector('input[name="cfg-' + k + '"][value="' + String(st[k]).replace(/"/g, "") + '"]');
        if (r) r.checked = true;
      });
    }
    function labels() {
      var st = read();
      (c.options || []).forEach(function (o) {
        var f = form.querySelector('[data-opt="' + o.id + '"] [data-val]');
        var ch = o.choices.filter(function (x) { return x.id === st[o.id]; })[0];
        if (f) f.textContent = ch ? ch.label : "";
      });
      return st;
    }
    function hashOf(st) {
      return "#cfg=" + Object.keys(st).map(function (k) { return k + ":" + st[k]; }).join(",");
    }
    function fromHash() {
      var m = /[#&]cfg=([^&]+)/.exec(location.hash);
      if (!m) return null;
      var st = {};
      decodeURIComponent(m[1]).split(",").forEach(function (pair) {
        var kv = pair.split(":");
        if (kv.length === 2) st[kv[0]] = kv[1];
      });
      return st;
    }

    function open() {
      if (opening) return opening;
      box.querySelector("[data-cfg-loading]").hidden = false;
      openBtn.disabled = true;
      var modUrl = new URL(url("assets/js/configurator.js"), document.baseURI).href;
      var cfg = Object.assign({}, c);
      if (c.model && c.model.src && !isTodo(c.model.src)) {
        cfg.model = Object.assign({}, c.model, { src: new URL(url(c.model.src), document.baseURI).href });
      } else cfg.model = null;
      opening = import(modUrl).then(function (mod) {
        return mod.mount(stage, cfg, read());
      }).then(function (h) {
        handle = h;
        box.cfg = h;                         /* for the console and for tests */
        openBtn.remove();
        box.querySelector("[data-cfg-loading]").hidden = true;
        tools.hidden = false;
        box.classList.add("is-open");
      }).catch(function (err) {
        box.querySelector("[data-cfg-loading]").textContent = "The 3D view could not load. Check the connection and try again.";
        openBtn.disabled = false; opening = null;
        if (window.console) console.error(err);
      });
      return opening;
    }

    form.addEventListener("change", function () {
      var st = labels();
      if (handle) handle.set(st);
      if (status) status.textContent = "";
    });

    openBtn.addEventListener("click", open);

    /* Warm up on intent: the moment a pointer or keyboard reaches the button,
       start fetching the module and Three.js, so the click finds them ready
       instead of starting a cold download. */
    var warmed = false;
    function warm() {
      if (warmed) return;
      warmed = true;
      var l = document.createElement("link");
      l.rel = "preconnect"; l.href = "https://cdn.jsdelivr.net"; l.crossOrigin = "anonymous";
      document.head.appendChild(l);
      import(new URL(url("assets/js/configurator.js"), document.baseURI).href)
        .then(function (mod) { if (mod.warm) mod.warm(!!(c.model && c.model.src && !isTodo(c.model.src))); })
        .catch(function () { warmed = false; });
    }
    openBtn.addEventListener("pointerenter", warm);
    openBtn.addEventListener("focus", warm);
    openBtn.addEventListener("touchstart", warm, { passive: true });

    tools.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || !handle) return;
      var pressOne = function () {
        Array.prototype.forEach.call(b.parentNode.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      };
      if (b.hasAttribute("data-time")) { handle.time(parseFloat(b.getAttribute("data-time"))); pressOne(); }
      else if (b.hasAttribute("data-view")) { handle.view(b.getAttribute("data-view")); pressOne(); }
      else if (b.hasAttribute("data-spin-toggle")) {
        var on = b.getAttribute("aria-pressed") !== "true";
        b.setAttribute("aria-pressed", on ? "true" : "false");
        handle.spin(on);
      } else if (b.hasAttribute("data-snap")) {
        var a = document.createElement("a");
        var st = read();
        a.download = (slug || "product") + "-" + Object.keys(st).map(function (k) { return st[k]; }).join("-") + ".png";
        a.href = handle.snapshot();
        document.body.appendChild(a); a.click(); a.remove();
      }
    });

    box.querySelector("[data-share]").addEventListener("click", function () {
      var h = hashOf(read());
      var link = location.href.split("#")[0] + h;
      try { history.replaceState(null, "", h); } catch (err) {}
      var done = function () { status.textContent = "Link copied."; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, function () { status.textContent = link; });
      else status.textContent = link;
    });

    /* Arriving on a configured link: apply it and open the view, since the
       visitor asked for exactly this. */
    var fromLink = fromHash();
    if (fromLink) {
      write(fromLink);
      labels();
      var section = box.closest("section");
      var land = function () { section.scrollIntoView({ block: "start", behavior: "instant" }); };
      land();
      /* images above it finish loading and push it down: land again */
      window.addEventListener("load", land, { once: true });
      open().then(land);
    } else labels();
  }

  function modelSection(p) {
    if (!p.model) return "";
    var m = p.model;
    var ready = m.src && !isTodo(m.src);
    if (!ready && !DRAFT) return "";

    var scrim = ready
      ? '<span class="embed__button">Open 3D viewer</span>'
      : '<span class="todo">TODO — add a .glb to assets/models/ and set model.src</span>';

    return (
      '<section class="section" id="model">' +
        '<h2 class="t-h2">Turn it around</h2>' +
        '<div class="embed embed--model" data-embed="model" data-src="' + esc(ready ? url(m.src) : "") + '"' +
          ' data-env="' + esc(m.environment ? url(m.environment) : "") + '">' +
          posterOpen(ready, "Open the interactive 3D viewer") +
            '<img src="' + esc(url(m.poster)) + '" alt="" loading="lazy" decoding="async">' +
            '<span class="embed__scrim">' + scrim +
              '<span class="embed__note">' + esc(plain(m.note)) +
                " Orbit with drag, zoom with scroll. The model and viewer load only when you click.</span>" +
            "</span>" +
          posterClose(ready) +
        "</div>" +
      "</section>"
    );
  }

  function gallerySection(p) {
    if (!p.gallery || !p.gallery.length) return "";

    /* Optional `group` on items ("Render", "CAD"...): the gallery splits into
       labelled sections, in the order each group first appears. */
    var names = [];
    p.gallery.forEach(function (g) { var n = g.group || ""; if (names.indexOf(n) === -1) names.push(n); });
    var grouped = names.length > 1 || names[0] !== "";

    var shot = 0;   /* lightbox index: stills only, clips play in place */
    function itemHtml(g) {
      if (g.video) {
        /* A looping clip, the site's stand-in for a GIF: muted, silent, played
           only while on screen (initClips), never under reduced motion.
           sound: true makes it a video to watch instead: sound and controls,
           played only when the visitor presses play. */
        return (
          '<figure class="gallery__item gallery__item--clip">' +
            '<span class="gallery__frame' + (g.fit === "contain" ? " gallery__frame--contain" : "") + '">' +
              (g.sound
                ? '<video controls playsinline preload="none"'
                : '<video data-clip muted loop playsinline preload="none" disablepictureinpicture') +
                ' poster="' + esc(url(g.poster)) + '" aria-label="' + esc(plain(g.alt)) + '">' +
                '<source src="' + esc(url(g.video)) + '" type="video/mp4"></video>' +
            "</span>" +
            (plain(g.caption) ? '<figcaption class="gallery__caption">' + val(g.caption) + "</figcaption>" : "") +
          "</figure>"
        );
      }
      var i = shot++;
      return (
        '<button class="gallery__item" type="button" data-lightbox="' + i + '">' +
          '<span class="gallery__frame' + (g.fit === "contain" ? " gallery__frame--contain" : "") + '">' +
            '<img src="' + esc(url(g.src)) + '" alt="' + esc(plain(g.alt)) +
              '" loading="lazy" decoding="async">' +
          "</span>" +
          (plain(g.caption) ? '<span class="gallery__caption">' + val(g.caption) + "</span>" : "") +
        "</button>"
      );
    }
    var items = names.map(function (n) {
      var list = p.gallery.filter(function (g) { return (g.group || "") === n; });
      var html = list.map(itemHtml).join("");
      if (!grouped) return html;
      return '<div class="gallery__group">' +
        (n ? '<h3 class="gallery__group-name t-label">' + esc(n) + "</h3>" : "") +
        '<div class="gallery gallery--sub">' + html + "</div></div>";
    }).join("");

    if (grouped) return (
      '<section class="section" id="gallery">' +
        '<h2 class="t-h2">Gallery</h2>' + items +
      "</section>"
    );

    return (
      '<section class="section" id="gallery">' +
        '<h2 class="t-h2">Gallery</h2>' +
        /* the count lets the stylesheet estimate the gallery's height before it is drawn */
        '<div class="gallery" style="--gal-n:' + p.gallery.length + ";--gal-rows:" + Math.ceil(p.gallery.length / 2) + '">' + items + "</div>" +
      "</section>"
    );
  }

  function pager(i) {
    function link(p, dir, cls) {
      if (!p) return '<div class="pager__link pager__empty"></div>';
      return (
        '<a class="pager__link ' + cls + '" href="' + esc(projectHref(p.slug)) + '">' +
          '<span class="t-label">' + dir + "</span>" +
          '<span class="t-h3 pager__title">' + esc(p.title) + "</span>" +
        "</a>"
      );
    }

    return (
      '<nav class="pager" aria-label="Project navigation">' +
        link(PROJECTS[i - 1], "← Previous", "pager__link--prev") +
        link(PROJECTS[i + 1], "Next →", "pager__link--next") +
      "</nav>"
    );
  }

  /* Optional `cover` on a project: a title card in place of the plain headline.
     Its number in the category, a row of small silhouettes, a product picture
     and a large title that runs over the picture's edge.
       cover: { src, alt, width, height, title: [...], line, marks, ink, ground }
     `ink` is the title colour where it lies on the picture; past the edge it is
     the page's own text colour. `ground` is the colour of a picture's plain
     background, continued under it on phones; strip: true also continues it to
     the right, when the picture has no empty space there for the title.
     beside: true keeps the title clear of the picture, except on phones;
     serif: true sets its words in a serif, to go with a serif logo; and
     shade: true darkens the picture's bottom edge on phones, where the
     title crosses it.
     A title line is text, or { logo, alt, width, height } for a picture in its
     own colours, or the same with tint: true for one coloured like the text. */
  var COVER_MARKS = {
    /* The cutting tool standing on its end, once per blade type. */
    "cutting-tool": { box: "0 0 40 120", ratio: "25 / 120",
      body: "M13 40h14l1.5 5h1.5c3 12 5 26 5 42v19c0 8-5 12-15 12S5 114 5 106V87c0-16 2-30 5-42h1.5zM14.5 28h11l1.5 10.5H13z",
      each: [
        ["#1f7a5c", "M17 27V10l6-8v25z"],                      /* straight knife */
        ["#c4262e", "M15.5 27V3h9v24z"],                       /* flat file */
        ["#2f6fd6", "M17 27C13 18 15 8 25 2c-3 8 0 16-2 25z"], /* curved knife */
        ["#e0559f", "M18 27l2-26 2 26z"]                       /* needle */
      ] },
    /* The scooter upright with its platforms out, in the rendered colours. */
    "scooter": { box: "0 0 128 120", ratio: "128 / 120", rule: "evenodd",
      body: "M50 17C50 7 56 2 64 2s14 5 14 15zM49 20h30v35H49zM57 26c0-2 1-3 3-3h8c2 0 3 1 3 3v22c0 2-1 3-3 3h-8c-2 0-3-1-3-3zM61 27v20h6V27zM46 57v12H33c-3 3-7 4-12 4H12C5 73 1 70 1 64s4-9 11-9h9c5 0 9 0 12 2zM12 59c-4 0-6 2-6 5s2 5 6 5h2V59zM17 67l3.5 -7l3.5 7zM23 60h7l-3.5 7zM29 67l3.5 -7l3.5 7zM35 60h7l-3.5 7zM47.5 57h33v12h-33zM82 57v12h13c3 3 7 4 12 4h9c7 0 11-3 11-9s-4-9-11-9h-9c-5 0-9 0-12 2zM116 59c4 0 6 2 6 5s-2 5-6 5h-2V59zM86 67l3.5 -7l3.5 7zM92 60h7l-3.5 7zM98 67l3.5 -7l3.5 7zM104 60h7l-3.5 7zM53 72h22l2 12H51zM50 86h28c8 3 12 8 12 15 0 11-10 17-26 17s-26-6-26-17c0-7 4-12 12-15zM43.4 97a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM52.4 95a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM61.4 94a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM70.4 95a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM79.4 97a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM47.4 106a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM56.9 105a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM65.9 105a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0zM75.4 106a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0 -5.2 0z",
      each: [["#7cc400", ""], ["#b3202a", ""], ["#2436c9", ""], ["#a3b3a4", ""]] },
    /* Four of the shades: wave, twist, tiered, and the lantern without legs. */
    "lamps": (function () {
      var legs = '<path d="M29 85h32c0 6-5 10-10 11H39c-5-1-10-5-10-11zM33 93l8 3-13 22-6-3zM57 93l-8 3 13 22 6-3z"/>';
      function ribs(d) { return '<path d="' + d + '" fill="none" style="stroke:var(--bg)" stroke-width="2"/>'; }
      return { box: "0 0 90 120", ratio: "90 / 120", body: "", each: [
        ["#e3b93f", '<path d="M19 4h52c8 8 8 16 3 25 7 8 7 17 0 26 5 9 4 18-5 27H21c-9-9-10-18-5-27-7-9-7-18 0-26-5-9-5-17 3-25z"/>' +
          ribs("M33 4c-5 9-5 17-2 25-4 9-4 18 0 26-3 9-3 18 3 27M45 4v78M57 4c5 9 5 17 2 25 4 9 4 18 0 26 3 9 3 18-3 27") + legs],
        ["#e5809b", '<path d="M25 6h40c12 13 18 24 18 38S77 70 67 82H23C13 70 7 58 7 44S13 19 25 6z"/>' +
          ribs("M38 6C22 26 22 56 46 82M52 6C42 30 46 58 62 82M26 10C10 34 12 62 30 82M64 8c-4 24 0 46 10 62") + legs],
        ["#8f7bd8", '<path d="M31 6h28c6 6 6 12 1 18 13 4 17 13 10 22 16 7 19 25 5 36H15C1 71 4 53 20 46c-7-9-3-18 10-22-5-6-5-12 1-18z"/>' +
          ribs("M28 24.5h34M18 46.5h54") + legs],
        ["#b98a5a", '<path d="M25 18h40c11 13 17 26 15 44-2 21-9 41-19 56H31C18 102 12 83 10 62 8 44 15 31 25 18z"/>' +
          ribs("M15 33c10-4 12 12 20 12s9-14 18-13 11 14 24 6M14 84c12-5 16 14 27 15s16-12 30-9")]
      ] };
    })(),
    /* The two concept sketches, then the car as it was built. */
    "race-car": (function () {
      function wheel(x) { return '<circle cx="' + x + '" cy="76" r="20.5" style="stroke:var(--bg)" stroke-width="5"/><circle cx="' + x + '" cy="76" r="8" style="fill:var(--bg)"/><circle cx="' + x + '" cy="76" r="3"/>'; }
      function hoop(d) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"/>'; }
      var sketch = hoop("M18 60L50 14h7l5 42") + '<circle cx="80" cy="38" r="10"/><path d="M30 54c20-4 30 2 46 0 14-2 20-8 36-8 30 0 60 12 75 24 2 6-2 12-8 13H40z"/>' + wheel(34) + wheel(134);
      var built = hoop("M118 54l7-46h6l32 60M128 34l20 34") + '<path d="M4 49l74-9 8 15h32l4-9h10l12 38H14L4 70z"/>' + wheel(72) + wheel(164);
      return { box: "0 0 190 100", ratio: "190 / 100", height: 0.68, body: "", each: [["#14b899", sketch], ["#4a6fe8", sketch], ["#5546e6", built]] };
    })(),
    /* The board, the board on its snow skis, and the Gnome with post and seat. */
    "skateboard": (function () {
      function wheel(x) { return '<circle cx="' + x + '" cy="103" r="15"/><circle cx="' + x + '" cy="103" r="5.5" style="fill:var(--bg)"/>'; }
      var deck = '<path d="M3 62c14 8 26 10 42 10h92c18 0 30-2 45-7 4-1 6 4 2 6-14 7-28 10-47 10H45C27 81 14 77 1 68c-3-3-1-8 2-6z"/>' +
        '<path d="M66 84h54l-5 11H71zM36 80h14l-3 14h-8zM138 80h14l-3 14h-8z"/>';
      var ski = '<path d="M139 84h12l3 8c8 4 10 10 12 15 8 3 14 0 20-7l4 3c-6 12-14 16-24 16h-38c-8 0-14-4-17-11l4-2c4 4 8 5 12 3 0-8 4-14 10-17z"/><circle cx="145" cy="102" r="6.5" style="fill:var(--bg)"/>';
      var gnome = '<path d="M147 72L133 14l6-2 15 60zM124 8c8-5 18-5 25 0l-2 6c-7-3-14-3-21 0zM73 72V42h7v30zM52 32c12-5 34-5 46 0 4 3 2 10-3 10H56c-6 0-8-7-4-10zM60 66h33v8H60z"/>';
      return { box: "0 0 190 120", ratio: "190 / 120", height: 0.82, body: "", each: [
        ["#e08a2e", deck + wheel(43) + wheel(145)],
        ["#d3222a", deck + wheel(43) + ski],
        ["#3f63d8", gnome + deck + wheel(43) + wheel(145)]
      ] };
    })(),
    /* One rack, two joined side by side, and one extended upwards. */
    "racks": (function () {
      /* a rack standing on the floor: uprights, a beam per shelf with its braces */
      function rack(x, w, top, shelves) {
        var d = "M" + x + " " + top + "h7V118h-7zM" + (x + w - 7) + " " + top + "h7V118h-7z", r = x + w - 7, l = x + 7;
        shelves.forEach(function (y) { d += "M" + l + " " + y + "H" + r + "v7H" + l + "zM" + l + " " + (y + 19) + "l12-12h6L" + l + " " + (y + 25) + "zM" + r + " " + (y + 19) + "l-12-12h-6L" + r + " " + (y + 25) + "z"; });
        return '<path d="' + d + '"/>';
      }
      function box(x, y, w, h) { return '<rect x="' + x + '" y="' + (y - h) + '" width="' + w + '" height="' + h + '" rx="1.5" opacity="0.6"/>'; }
      return { box: "0 0 124 120", ratio: "124 / 120", body: "", each: [
        ["#f0432a", rack(30, 64, 44, [52, 88]) + box(41, 51, 22, 17) + box(65, 51, 17, 11) + box(44, 87, 32, 15)],
        ["#e0a800", rack(3, 62, 44, [52, 88]) + rack(58, 62, 44, [66, 94]) + box(14, 51, 34, 20) + box(70, 65, 18, 26) + box(91, 65, 16, 12)],
        ["#2f86e0", rack(30, 64, 4, [12, 50, 88]) + box(42, 49, 34, 18) + box(44, 87, 16, 14) + box(62, 87, 20, 20)]
      ] };
    })(),
    /* The stand as in the render, in four of its colours. */
    "shaver-stand": (function () {
      function part(d) { return '<path d="' + d + '" style="stroke:var(--bg)" stroke-width="13" stroke-linejoin="round"/>'; }
      function hole(x, y, rx, ry, turn) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + turn + " " + x + " " + y + ')" style="fill:var(--bg)" opacity="0.6"/>'; }
      var stand =
        part("M410 560L560 590 950 600 1018 660V722L945 778 905 752V797C860 815 800 815 750 806L412 600z") +                                     /* base */
        part("M643 84C650 60 690 60 698 80L706 226H718V84C730 34 808 34 826 84L848 190 868 216V690H650z") +                                       /* tall holder */
        part("M762 345C770 250 1060 260 1068 370V436L1040 446C980 500 975 570 905 625L800 662C775 655 768 630 766 600z") + hole(914, 352, 128, 56, 8) +   /* large cup */
        part("M541 385C545 335 703 335 707 385V632L560 560z") + hole(624, 385, 64, 27, 0) +                                                        /* small cup */
        part("M418 455L446 410 520 398 530 428C590 470 585 610 700 630 706 680 670 712 610 710L414 585z");                                        /* tray */
      return { box: "398 34 682 786", ratio: "682 / 786", body: "", each: [["#5fc96a", stand], ["#7a6ff0", stand], ["#e673c0", stand], ["#3f93e6", stand]] };
    })(),
    /* Worn on the strap, unclipped from it, and held as a torch. */
    "headlamp": (function () {
      var torch = '<path d="M12 70h18c4 0 6 2 6 6v18c0 4-2 6-6 6H12c-4 0-6-2-6-6V76c0-4 2-6 6-6zM13 75c-1 0-2 1-2 2v16c0 1 1 2 2 2h16c1 0 2-1 2-2V77c0-1-1-2-2-2zM39 75h48v20H39zM45 85a4 4 0 1 0 8 0a4 4 0 1 0-8 0zM58 85a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM90 75h10c3 0 5 2 5 5v10c0 3-2 5-5 5H90z"/>';
      var strap = '<g fill="none" stroke="currentColor" stroke-width="6"><path d="M15 67C15 36 105 36 105 72"/><path d="M60 68C50-8 86-14 86 46"/></g>';
      return { box: "0 0 112 120", ratio: "112 / 120", rule: "evenodd", body: "", each: [
        ["#2f6fd6", strap + torch],
        ["#d9b800", strap + '<path d="M42 66h38v8H42z"/><g transform="translate(0 19)">' + torch + "</g>"],
        ["#1fa8e8", '<g transform="rotate(50 56 60) translate(1 -25)">' + torch + "</g>"]
      ] };
    })()
  };
  function coverMarks(m) {
    if (!m) return "";
    return '<div class="cover__marks" aria-hidden="true">' + m.each.map(function (e) {
      return '<svg viewBox="' + m.box + '" preserveAspectRatio="none" style="color:' + e[0] + ";aspect-ratio:" + m.ratio + (m.height ? ";--h:" + m.height : "") + '" fill="' + e[0] + '" fill-rule="' + (m.rule || "nonzero") + '">' + (e[1].charAt(0) === "<" ? e[1] : '<path d="' + m.body + e[1] + '"/>') + "</svg>";
    }).join("") + "</div>";
  }
  function coverTitleLine(t) {
    if (!t.logo) return "<span>" + esc(t) + "</span>";
    if (t.tint) {
      var mask = "url(&quot;" + esc(url(t.logo)) + "&quot;) 0 0 / 100% 100% no-repeat";
      return '<span class="cover__logo cover__logo--tint" role="img" aria-label="' + esc(t.alt) + '" style="aspect-ratio:' + t.width + " / " + t.height +
        ";-webkit-mask:" + mask + ";mask:" + mask + '"></span>';
    }
    return '<img class="' + (t.symbol ? "cover__symbol" : "cover__logo") + '"' + (t.size ? ' style="width:' + t.size + 'em"' : "") +
      ' src="' + esc(url(t.logo)) + '" alt="' + esc(t.alt) + '" width="' + t.width + '" height="' + t.height + '" decoding="async">';
  }
  /* o: { tag, lazy } — the home list shows the same card under an h3, loaded lazily. */
  function coverHtml(p, o) {
    var c = p.cover;
    o = o || {};
    var tag = o.tag || "h1";
    var n = PROJECTS.filter(function (q) { return q.category === p.category; }).indexOf(p) + 1;
    return (
      '<div class="cover' + (c.beside ? " cover--beside" : "") + (c.serif ? " cover--serif" : "") + (c.shade ? " cover--shade" : "") + '" style="--ink:' + esc(c.ink) + '">' +
        (c.marks ? coverMarks(COVER_MARKS[c.marks]) : "") +   /* leave marks out for a card without silhouettes */
        '<span class="cover__num" aria-hidden="true">' + (n < 10 ? "0" : "") + n + "/</span>" +
        '<div class="cover__pic' + (c.strip ? " cover__pic--strip" : "") + '"' + (c.ground ? ' style="background:' + esc(c.ground) + '"' : "") + ">" +
          '<img src="' + esc(url(c.src)) + '" alt="' + esc(plain(c.alt)) + '" width="' + c.width + '" height="' + c.height + '" ' + (o.lazy ? 'loading="lazy"' : 'fetchpriority="high"') + ' decoding="async">' +
        "</div>" +
        "<" + tag + ' class="cover__title">' + c.title.map(coverTitleLine).join(" ") + "</" + tag + ">" +
        '<p class="cover__line">' + esc(plain(c.line)) + "</p>" +
      "</div>"
    );
  }

  /* board: { ground, steps } is one continuous coloured board that tells the
     project as a story, above the gallery. Each step has a heading and text, and
     `pics: [{ src, alt, width, height, caption, ink }]` (ink: a drawing on white
     that should sit straight on the board). `wide: true` puts the picture under
     the text; `notes: [{ at: [x, y], side, label }]` then point lines at it, with
     x and y in percent of the picture. */
  function boardPic(g) {
    return '<figure class="board__pic"><img' + (g.ink ? ' class="board__ink"' : "") + ' src="' + esc(url(g.src)) + '" alt="' + esc(plain(g.alt)) +
      '" width="' + g.width + '" height="' + g.height + '" loading="lazy" decoding="async">' +
      (g.caption ? "<figcaption>" + esc(g.caption) + "</figcaption>" : "") + "</figure>";
  }
  function boardNotes(b) {
    var notes = b.notes.slice().sort(function (m, n) { return m.at[1] - n.at[1]; });   /* numbered from the top down */
    return '<div class="board__called"' + (b.size ? ' style="--w:' + b.size + '"' : "") + '><div class="board__subject">' + boardPic(b.pics[0]) +
        notes.map(function (n, i) {
          return '<span class="board__dot" aria-hidden="true" style="left:' + n.at[0] + "%;top:" + n.at[1] + '%">' + (i + 1) + "</span>";
        }).join("") +
      '</div><ol class="board__notes">' +
        notes.map(function (n) {
          return '<li class="board__note board__note--' + n.side + '" style="--x:' + n.at[0] / 100 + ";--y:" + n.at[1] + '%"><span>' + esc(n.label) + "</span></li>";
        }).join("") +
      "</ol></div>";
  }
  function boardSection(p) {
    if (!p.board) return "";
    return '<section class="board" id="story" style="--ground:' + esc(p.board.ground) + '">' +
      p.board.steps.map(function (b) {
        return '<div class="board__step' + (b.wide ? " board__step--wide" : "") + (b.flip ? " board__step--flip" : "") + '">' +
          '<div class="board__text"><h2>' + esc(b.heading) + "</h2><p>" + esc(b.text) + "</p></div>" +
          (b.notes ? boardNotes(b) : '<div class="board__pics">' + b.pics.map(boardPic).join("") + "</div>") +
        "</div>";
      }).join("") +
    "</section>";
  }

  function buildProjectPage() {
    var mount = document.querySelector("[data-project]");
    if (!mount) return;

    var slug = document.body.getAttribute("data-slug");
    var i = indexOfSlug(slug);

    if (i === -1) {
      mount.innerHTML =
        '<section class="section"><h1 class="t-h1">Project not found</h1>' +
        '<p class="t-lead" style="margin-top:1.25rem">No project in projects.js has the slug ' +
        "<code>" + esc(slug) + "</code>.</p></section>";
      return;
    }

    var p = PROJECTS[i];

    /* Placeholder gallery art (an .svg whose alt is still TODO) is for the owner only.
       Filtered here so the gallery, its layout sizing and the lightbox all agree. */
    if (!DRAFT && p.gallery) {
      p.gallery = p.gallery.filter(function (g) { return !(/\.svg$/i.test(g.src) && isTodo(g.alt)); });
    }

    mount.innerHTML =
      '<section class="phero">' +
        '<a class="phero__back" href="' + esc(BASE + "index.html") + '">' +
          '<span aria-hidden="true">←</span> All projects</a>' +

        '<div class="phero__rule">' +
          '<span class="phero__year t-data">' + (keep(p.year) ? val(p.year) : "") + "</span>" +
        "</div>" +

        (p.cover
          ? coverHtml(p)
          : '<h1 class="t-h1">' + esc(p.title) + "</h1>" +
            (plain(p.tagline) ? '<p class="t-lead phero__tagline">' + esc(plain(p.tagline)) + "</p>" : "")) +
        heroLinks(p) +
        (demoTop(p)
          ? '<div class="phero__media phero__media--demo" id="demo">' + demoEmbed(p, true) + "</div>"
          : videoHero(p)
          ? '<div class="phero__media phero__media--demo" id="video">' + videoEmbed(p.video) + "</div>" +
            (chaptersHtml(p.video) ? '<div class="videos__title">' + chaptersHtml(p.video) + "</div>" : "")
          : '<div class="phero__media' + (p.game ? " phero__media--game" : "") + '"' +
              /* hero: { aspect: "21 / 9" } overrides the standard 16:9 frame */
              (p.hero && p.hero.aspect ? ' style="aspect-ratio:' + esc(p.hero.aspect) + '"' : "") + ">" + heroMedia(p) + "</div>") +
      "</section>" +

      (p.video && p.video.top ? (videoHero(p) ? "" : videoSection(p)) + topVideosSection(p) : "") +   /* video: { top: true } puts it right under the hero */

      boardSection(p) +
      gallerySection(p) +   /* pictures first: the quickest way to see what a project is */
      overview(p) +
      breakdown(p) +
      configuratorSection(p) +
      spinSection(p) +
      compareSection(p) +
      modelSection(p) +
      demoSection(p) +
      (p.video && p.video.top ? "" : (videoHero(p) ? "" : videoSection(p)) + topVideosSection(p)) +
      moreVideosSection(p) +
      pager(i);

    loadGame(p);
  }

  /* --- music page ---------------------------------------------------------
     One card per song in window.SONGS, each with SoundCloud's own player. The
     players load as they come near the screen, not all at once. They also
     keep the peace: starting one pauses the others and the bar player, and
     the bar player pauses them in turn (the "swl-audio" event).
     ----------------------------------------------------------------------- */

  var SC_COLOR = "1c66e0";

  /* The Audio Visualizer project, switched on above the songs. Its address is
     the visualizer project's demo URL in projects.js. */
  function initMusicViz() {
    var box = document.querySelector("[data-viz]");
    if (!box) return;
    var proj = (window.PROJECTS || []).filter(function (p) { return p.slug === "audio-visualizer"; })[0];
    var src = proj && proj.demo && proj.demo.url && !isTodo(proj.demo.url) ? proj.demo.url : null;
    if (!src) { box.remove(); return; }
    var btn = box.querySelector("[data-viz-toggle]");
    var stage = box.querySelector(".viz__stage");
    var note = box.querySelector(".viz__note");
    btn.addEventListener("click", function () {
      var on = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.querySelector("[data-label]").textContent = on ? "Turn off the visualizer" : "Turn on the visualizer";
      stage.hidden = note.hidden = !on;
      if (on) {
        var f = document.createElement("iframe");
        f.src = src;
        f.title = "Audio visualizer";
        f.allow = "autoplay; fullscreen; microphone; display-capture";
        f.allowFullscreen = true;
        stage.appendChild(f);
      } else {
        stage.innerHTML = "";   /* unloading it stops the mic or screen share too */
      }
    });
  }

  function buildMusic() {
    var mount = document.querySelector("[data-songs]");
    if (!mount) return;
    var count = document.querySelector("[data-song-count]");
    if (count) count.textContent = SONGS.length === 1 ? "One track" : SONGS.length + " tracks";

    if (!SONGS.length) {
      mount.innerHTML = DRAFT
        ? '<p class="notice"><span class="todo">TODO</span> Add a song to <code>window.SONGS</code> in projects.js.</p>'
        : '<p class="t-lead">New music soon.</p>';
      return;
    }

    mount.innerHTML = SONGS.map(function (sg) {
      var src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent(sg.url) +
        "&color=%23" + SC_COLOR + "&auto_play=false&hide_related=true&show_comments=false" +
        "&show_user=true&show_reposts=false&show_teaser=false&visual=true";
      var meta = [sg.artist, sg.year].filter(function (x) { return x && !isTodo(x); });
      return (
        '<article class="song" id="' + esc(songId(sg)) + '">' +
          '<div class="song__player">' +
            '<iframe loading="lazy" allow="autoplay; encrypted-media" title="' + esc(songTitle(sg)) + ' on SoundCloud"' +
            ' src="' + esc(src) + '"></iframe>' +
          "</div>" +
          '<div class="song__body">' +
            '<h2 class="song__title">' + esc(songTitle(sg)) + "</h2>" +
            (meta.length ? '<p class="song__meta t-label">' + meta.map(esc).join(" &middot; ") + "</p>" : "") +
            (sg.note && keep(sg.note) ? '<p class="song__note">' + val(sg.note) + "</p>" : "") +
            '<a class="song__link" href="' + esc(sg.url) + '" target="_blank" rel="noopener noreferrer">Open on SoundCloud <span aria-hidden="true">&#8599;</span></a>' +
          "</div>" +
        "</article>"
      );
    }).join("");

    /* Keep the players from talking over each other. */
    var frames = mount.querySelectorAll(".song__player iframe");
    var api = document.createElement("script");
    api.src = "https://w.soundcloud.com/player/api.js";
    api.onload = function () {
      var widgets = Array.prototype.map.call(frames, function (f, i) {
        var w = window.SC.Widget(f);
        w.bind(window.SC.Widget.Events.PLAY, function () {
          widgets.forEach(function (o, j) { if (j !== i) o.pause(); });
          document.dispatchEvent(new CustomEvent("swl-audio", { detail: { from: "song-" + i } }));
        });
        return w;
      });
      document.addEventListener("swl-audio", function (e) {
        if (e.detail && e.detail.from === "bar") widgets.forEach(function (w) { w.pause(); });
      });
    };
    document.head.appendChild(api);
  }

  /* --- comedy page ----------------------------------------------------------
     One card per entry in window.COMEDY. YouTube videos use the site's own
     click-to-load player (privacy-enhanced; nothing is requested from YouTube
     until someone presses play; the poster is YouTube's own thumbnail).
     Shorts get a tall frame. Anything else becomes a card that opens the link.
     ----------------------------------------------------------------------- */

  /* --- ArtStation ------------------------------------------------------------
     A grid of square covers on the home page; each opens the piece on
     ArtStation in a new tab. Data: window.ARTSTATION in projects.js.
     ----------------------------------------------------------------------- */

  function buildArtstation() {
    var mount = document.querySelector("[data-artstation]");
    var as = window.ARTSTATION;
    if (!mount) return;
    if (!as || !as.projects || !as.projects.length) { mount.remove(); return; }
    mount.innerHTML =
      '<div class="work__head">' +
        '<h2 class="t-h2">3D art on ArtStation</h2>' +
        '<a class="song__link" href="' + esc(as.url) + '" target="_blank" rel="noopener">All of it on ArtStation ↗</a>' +
      "</div>" +
      '<ul class="as-grid">' +
        as.projects.map(function (it) {
          return (
            '<li><a class="as-tile" href="' + esc(it.url) + '" target="_blank" rel="noopener">' +
              '<span class="as-tile__frame"><img src="' + esc(url(it.image)) + '" alt="" width="480" height="480" loading="lazy" decoding="async"></span>' +
              '<span class="as-tile__title">' + esc(it.title) + "</span>" +
            "</a></li>"
          );
        }).join("") +
      "</ul>";
  }

  function buildComedy() {
    var mount = document.querySelector("[data-clips]");
    if (!mount) return;
    /* a Short without a vertical thumbnail falls back to the landscape one, cropped */
    mount.addEventListener("error", function (e) {
      var im = e.target;
      if (!im || im.tagName !== "IMG" || !im.getAttribute("data-fallback")) return;
      im.src = im.getAttribute("data-fallback");
      im.removeAttribute("data-fallback");
      im.classList.add("is-cropped");
    }, true);
    var count = document.querySelector("[data-clip-count]");
    if (count) count.textContent = COMEDY.length ? (COMEDY.length === 1 ? "One video" : COMEDY.length + " videos") : "";

    if (!COMEDY.length) {
      mount.innerHTML = DRAFT
        ? '<p class="notice"><span class="todo">TODO</span> Paste your videos into <code>window.COMEDY</code> in projects.js: a YouTube link, a Short, or any other link.</p>'
        : '<p class="t-lead">New videos soon.</p>';
      return;
    }

    mount.innerHTML = COMEDY.map(function (c, i) {
      var v = parseVideo(c.url), title = clipTitle(c, i);
      var meta = [c.year].filter(function (x) { return x && !isTodo(x); });
      var media;
      if (v.kind === "youtube") {
        media =
          '<div class="embed clip__player' + (v.short ? " embed--short" : "") + '" data-embed="youtube" data-id="' + esc(v.id) + '">' +
            posterOpen(true, "Play " + title) +
              (v.short
                /* Shorts have a vertical thumbnail (oar2); if one is missing, crop the landscape one */
                ? '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/oar2.jpg" alt="" loading="lazy" decoding="async"' +
                  ' data-fallback="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg">'
                : '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="" loading="lazy" decoding="async">') +
              '<span class="embed__scrim"><span class="embed__button"><span class="embed__play" aria-hidden="true"></span>Play</span></span>' +
            posterClose(true) +
          "</div>";
        meta.push(v.short ? "YouTube Short" : "YouTube");
      } else {
        media =
          '<a class="clip__card" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="clip__platform">' + esc(v.name) + "</span>" +
            '<span class="clip__open">Watch on ' + esc(v.name) + ' <span aria-hidden="true">&#8599;</span></span>' +
          "</a>";
      }
      var watch = v.kind === "youtube"
        ? '<a class="song__link" href="' + esc(c.url) + '" target="_blank" rel="noopener noreferrer">Open on YouTube <span aria-hidden="true">&#8599;</span></a>'
        : "";
      return (
        '<article class="clip' + (v.short ? " clip--short" : "") + '" id="' + esc(clipId(c, i)) + '">' +
          media +
          '<div class="song__body">' +
            '<h2 class="song__title">' + esc(title) + "</h2>" +
            (meta.length ? '<p class="song__meta t-label">' + meta.map(esc).join(" &middot; ") + "</p>" : "") +
            (c.note && keep(c.note) ? '<p class="song__note">' + val(c.note) + "</p>" : "") +
            watch +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  /* --- structured data ---------------------------------------------------
     One JSON-LD block, built from the same projects.js everything else comes
     from, so it can never drift from the page: a Person on the home page, a
     CreativeWork plus a breadcrumb on a project page. TODO values are left
     out rather than published.
     ----------------------------------------------------------------------- */

  var ORIGIN = "https://swlportfolio.com/";

  function real(v) { return v && !isTodo(v) ? v : null; }

  function jsonLd(slug) {
    var person = {
      "@type": "Person",
      "@id": ORIGIN + "#person",
      name: SITE.name,
      jobTitle: real(SITE.role) || undefined,
      url: ORIGIN,
      address: real(SITE.location) ? { "@type": "PostalAddress", addressLocality: SITE.location } : undefined,
      /* Same rule as the visible links: a URL with TODO anywhere in it is not real. */
      sameAs: (SITE.links || []).map(function (l) { return l.url; })
        .filter(function (u) { return u && !/TODO/.test(u) && /^https?:/.test(u); })
    };
    if (!person.sameAs.length) delete person.sameAs;

    var graph = [person];
    if (document.body.getAttribute("data-page") === "music" && SONGS.length) {
      graph.push({
        "@type": "ItemList",
        name: "Music",
        itemListElement: SONGS.map(function (sg, i) {
          return { "@type": "ListItem", position: i + 1, item: {
            "@type": "MusicRecording", name: songTitle(sg), url: sg.url,
            byArtist: sg.artist ? { "@type": "MusicGroup", name: sg.artist } : undefined
          } };
        })
      });
    }
    if (document.body.getAttribute("data-page") === "bio") {
      graph.push({ "@type": "ProfilePage", url: ORIGIN + "bio.html", mainEntity: { "@id": ORIGIN + "#person" } });
    }

    if (slug) {
      var i = indexOfSlug(slug);
      if (i > -1) {
        var p = PROJECTS[i], page = ORIGIN + "projects/" + slug + ".html";
        var work = {
          "@type": p.category === "Physical products" ? "Product" : "CreativeWork",
          name: p.title,
          url: page,
          description: real(p.summary) || real(p.tagline) || undefined,
          creator: { "@type": "Person", name: SITE.name },
          dateCreated: ((real(p.year) || "").match(/\d{4}/) || [])[0],   /* "2024–present" → 2024 */
          genre: real(p.category) || undefined,
          image: p.thumb ? ORIGIN + String(p.thumb).replace(/^\.?\//, "") : undefined,
          keywords: (p.tools || []).filter(function (t) { return real(t); }).join(", ") || undefined
        };
        graph.push(work);
        graph.push({
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Projects", item: ORIGIN },
            { "@type": "ListItem", position: 2, name: p.title, item: page }
          ]
        });
      }
    }

    var el = document.createElement("script");
    el.type = "application/ld+json";
    el.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
    document.head.appendChild(el);
  }

  /* --- theme -------------------------------------------------------------
     Light (the default), Dark, and Disco. The <head> script has already
     applied the stored choice, so this only has to draw the control and
     handle clicks. Anything that paints its own colours — the game, the
     configurator — listens for "swl-theme" and re-reads the tokens.
     ----------------------------------------------------------------------- */

  var THEME_KEY = "swl-theme";
  var THEMES = [
    { id: "light", label: "Light", icon: '<circle cx="8" cy="8" r="3.2"/><path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3.1 3.1l1.1 1.1M11.8 11.8l1.1 1.1M12.9 3.1l-1.1 1.1M4.2 11.8l-1.1 1.1"/>' },
    { id: "dark",  label: "Dark",  icon: '<path d="M13 9.4A5.6 5.6 0 0 1 6.6 3 5.8 5.8 0 1 0 13 9.4z"/>' },
    { id: "disco", label: "Disco", icon: '<path d="M8 0.8v2.4"/><circle cx="8" cy="8.8" r="5.4"/><path d="M2.8 7.2h10.4M2.8 10.4h10.4M8 3.4v10.8"/><path d="M5.2 4.2c-0.9 1.3-1.3 2.9-1.3 4.6s0.4 3.3 1.3 4.6M10.8 4.2c0.9 1.3 1.3 2.9 1.3 4.6s-0.4 3.3-1.3 4.6"/>' }
  ];
  function storedTheme() {
    try { var t = localStorage.getItem(THEME_KEY); return t === "dark" || t === "disco" ? t : "light"; } catch (e) { return "light"; }
  }
  /* The header offers Light and Dark; Disco is a hidden extra, switched on
     from the Bio page (data-disco-toggle), and switched off there or by
     picking Light or Dark. */
  var BASE_KEY = "swl-theme-base";
  function themeSwitch() {
    var cur = storedTheme();
    return (
      '<div class="theme" role="radiogroup" aria-label="Colour theme">' +
        THEMES.filter(function (t) { return t.id !== "disco"; }).map(function (t) {
          return '<button type="button" class="theme__btn" role="radio" data-theme-set="' + t.id + '"' +
                 ' aria-checked="' + (cur === t.id ? "true" : "false") + '" title="' + t.label + ' theme">' +
                 '<svg viewBox="0 0 16 16" aria-hidden="true">' + t.icon + "</svg>" +
                 '<span class="visually-hidden">' + t.label + "</span></button>";
        }).join("") +
      "</div>"
    );
  }
  function setTheme(id) {
    try { localStorage.setItem(THEME_KEY, id); } catch (err) {}
    document.documentElement.setAttribute("data-theme", id);
    Array.prototype.forEach.call(document.querySelectorAll("[data-theme-set]"), function (b) {
      b.setAttribute("aria-checked", b.getAttribute("data-theme-set") === id ? "true" : "false");
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-disco-toggle]"), function (b) {
      b.setAttribute("aria-pressed", id === "disco" ? "true" : "false");
      var l = b.querySelector("[data-label]");
      if (l) l.textContent = id === "disco" ? "Stop the disco" : "Disco mode";
    });
    document.dispatchEvent(new CustomEvent("swl-theme", { detail: { theme: id } }));
  }
  function initTheme() {
    if (storedTheme() === "disco") setTheme("disco");   /* draw the Bio button pressed */
    document.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-theme-set]");
      if (btn) { setTheme(btn.getAttribute("data-theme-set")); return; }
      var disco = e.target.closest("[data-disco-toggle]");
      if (!disco) return;
      if (storedTheme() === "disco") {
        var base = "light";
        try { base = localStorage.getItem(BASE_KEY) === "dark" ? "dark" : "light"; } catch (err) {}
        setTheme(base);
      } else {
        try { localStorage.setItem(BASE_KEY, storedTheme()); } catch (err) {}
        setTheme("disco");
      }
    });
  }

  /* --- lazy embeds ------------------------------------------------------- */

  var YT = "https://www.youtube-nocookie.com";
  function tellPlayer(frame, func, args) {
    frame.contentWindow.postMessage(JSON.stringify({ event: "command", func: func, args: args, id: 1, channel: "widget" }), YT);
  }

  function initEmbeds() {
    window.addEventListener("message", function (e) {
      if (e.origin !== YT) return;
      Array.prototype.forEach.call(document.querySelectorAll(".embed[data-playing] iframe.embed__frame"), function (f) {
        if (f.contentWindow === e.source && /"event":"(onReady|initialDelivery|infoDelivery)"/.test(String(e.data))) f.setAttribute("data-ready", "");
      });
    });
    document.addEventListener("click", function (e) {
      var chapter = e.target.closest("button.videos__chapter");
      if (chapter) {
        var host = chapter.closest(".videos__item, .section, .phero");
        var target = host && host.querySelector('.embed[data-embed="youtube"]');
        if (!target) return;
        /* Already playing: jump inside the running player. Loading a new one takes seconds. */
        var running = target.querySelector("iframe.embed__frame");
        if (running && running.hasAttribute("data-ready")) {
          tellPlayer(running, "seekTo", [Number(chapter.getAttribute("data-start")), true]);
          tellPlayer(running, "playVideo", []);
          return;
        }
        if (target.hasAttribute("data-playing")) {
          target.innerHTML = target.getAttribute("data-poster-html");
          target.removeAttribute("data-playing");
        }
        target.setAttribute("data-start", chapter.getAttribute("data-start"));
        var p0 = target.querySelector("button.embed__poster");
        if (p0) p0.click();
        return;
      }
      var poster = e.target.closest("button.embed__poster");
      if (!poster) return;

      var embed = poster.closest(".embed");
      if (!embed) return;

      var kind = embed.getAttribute("data-embed");
      var frame = document.createElement("iframe");
      frame.className = "embed__frame";
      frame.setAttribute("loading", "lazy");

      if (kind === "model") {
        var msrc = embed.getAttribute("data-src");
        if (!msrc) return;
        loadModelViewer(embed, msrc, embed.getAttribute("data-env"));
        return;
      }

      if (kind === "youtube") {
        var id = embed.getAttribute("data-id");
        if (!id) return;
        frame.src =
          "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) +
          "?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin) +
          (embed.getAttribute("data-start") ? "&start=" + encodeURIComponent(embed.getAttribute("data-start")) : "");
        embed.removeAttribute("data-start");
        /* Ask the player to report back; its first answer marks it ready for jumps. */
        frame.addEventListener("load", function () {
          if (frame.contentWindow) frame.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}', YT);
        });
        frame.title = "Video player";
        frame.allow =
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
        frame.allowFullscreen = true;
      } else {
        var src = embed.getAttribute("data-src");
        if (!src) return;
        frame.src = src;
        frame.title = "Live demo";
        frame.allow = "autoplay; fullscreen; xr-spatial-tracking; microphone";
        frame.allowFullscreen = true;
      }

      if (kind === "youtube") {
        Array.prototype.forEach.call(document.querySelectorAll('.embed[data-embed="youtube"][data-playing]'), function (other) {
          other.innerHTML = other.getAttribute("data-poster-html");
          other.removeAttribute("data-playing");
        });
        embed.setAttribute("data-poster-html", embed.innerHTML);
        embed.setAttribute("data-playing", "");
      }
      embed.innerHTML = "";
      embed.appendChild(frame);
    });
  }

  /* <model-viewer> is a web component; the script is added once, on first use. */
  var modelViewerLoading = null;
  function loadModelViewer(embed, src, env) {
    embed.setAttribute("data-loading", "true");
    if (!modelViewerLoading) {
      modelViewerLoading = new Promise(function (resolve, reject) {
        if (window.customElements && customElements.get("model-viewer")) return resolve();
        var sc = document.createElement("script");
        sc.type = "module";
        sc.src = "https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js";
        sc.onload = resolve; sc.onerror = reject;
        document.head.appendChild(sc);
      });
    }
    modelViewerLoading.then(function () {
      var mv = document.createElement("model-viewer");
      mv.className = "embed__frame";
      mv.setAttribute("src", src);
      mv.setAttribute("loading", "eager");   /* the visitor asked for it; do not wait for intersection */
      mv.setAttribute("camera-controls", "");
      mv.setAttribute("touch-action", "pan-y");
      mv.setAttribute("shadow-intensity", "1");
      mv.setAttribute("exposure", "1");
      mv.setAttribute("auto-rotate", "");
      mv.setAttribute("auto-rotate-delay", "1500");
      mv.setAttribute("interaction-prompt", "none");
      if (env) mv.setAttribute("environment-image", env);
      mv.setAttribute("alt", "Interactive 3D model");
      embed.innerHTML = "";
      embed.appendChild(mv);
      embed.removeAttribute("data-loading");
    }).catch(function () {
      embed.removeAttribute("data-loading");
      var note = embed.querySelector(".embed__note");
      if (note) note.innerHTML = '<span class="notice">The 3D viewer didn\u2019t load \u2014 reload to try again.</span>';
    });
  }

  /* --- compare sliders --------------------------------------------------- */

  function initCompare() {
    document.querySelectorAll("[data-compare]").forEach(function (fig) {
      var range = fig.querySelector(".compare__range");
      var before = fig.querySelector(".compare__before");
      var handle = fig.querySelector(".compare__handle");
      function set(v) {
        fig.style.setProperty("--split", v + "%");
        range.setAttribute("aria-valuetext", Math.round(v) + "% " + (range.getAttribute("aria-label") || ""));
      }
      range.addEventListener("input", function () { set(parseFloat(range.value)); });
      set(50);
    });
  }

  /* Turntable playback: drag (or the slider, or arrows) steps the frame.
     Everything after the first frame is fetched once, on first use. */
  function initSpin() {
    var figs = document.querySelectorAll("[data-spin]");
    if (!figs.length) return;

    Array.prototype.forEach.call(figs, function (fig) {
      var list;
      try { list = JSON.parse(fig.getAttribute("data-spin")); } catch (e) { return; }
      if (!list || list.length < 2) return;

      var img = fig.querySelector(".spin__frame");
      var range = fig.querySelector("[data-spin-range]");
      var loadBox = fig.querySelector("[data-spin-load]");
      var bar = fig.querySelector("[data-spin-bar]");
      var n = list.length, at = 0, loaded = false, loading = false, cache = [];

      function show(i) {
        i = ((i % n) + n) % n;
        if (i === at && img.getAttribute("src") === list[i]) return;
        at = i;
        img.src = list[i];
        if (range && +range.value !== i) range.value = i;
      }

      /* Fetch the rest once, in order, keeping a reference so the browser
         does not evict them; the bar shows how far it has got. */
      function preload() {
        if (loaded || loading) return;
        loading = true;
        if (loadBox) loadBox.hidden = false;
        var done = 0;
        list.forEach(function (src) {
          var im = new Image();
          im.decoding = "async";
          im.onload = im.onerror = function () {
            done++;
            if (bar) bar.style.width = Math.round(done / n * 100) + "%";
            if (done === n) {
              loaded = true; loading = false;
              if (loadBox) loadBox.hidden = true;
            }
          };
          im.src = src;
          cache.push(im);
        });
      }

      /* A drag of the stage's full width turns the object all the way round. */
      var dragging = false, lastX = 0, acc = 0;
      var stage = fig.querySelector(".spin__stage");

      stage.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        dragging = true; lastX = e.clientX; acc = 0;
        fig.classList.add("is-turning");
        try { stage.setPointerCapture(e.pointerId); } catch (err) {}
        preload();
        e.preventDefault();
      });
      stage.addEventListener("pointermove", function (e) {
        if (!dragging) return;
        var w = stage.getBoundingClientRect().width || 1;
        acc += (e.clientX - lastX) / w * n * 1.35;
        lastX = e.clientX;
        var steps = acc > 0 ? Math.floor(acc) : Math.ceil(acc);
        if (steps) { show(at - steps); acc -= steps; }
      });
      function release() { dragging = false; fig.classList.remove("is-turning"); }
      stage.addEventListener("pointerup", release);
      stage.addEventListener("pointercancel", release);
      stage.addEventListener("dragstart", function (e) { e.preventDefault(); });

      if (range) {
        range.addEventListener("pointerdown", preload);
        range.addEventListener("keydown", preload);
        range.addEventListener("input", function () { show(+range.value); });
      }
    });
  }

  /* --- command palette + keyboard shortcuts ------------------------------
     Ctrl/⌘ K opens a jump list of every project. On project pages, [ and ]
     step to the previous / next project. Neither steals keys from inputs.
     ----------------------------------------------------------------------- */

  /* "f16" should find "F-16": fold case and drop punctuation before matching. */
  function fold(str) { return String(str || "").toLowerCase().replace(/[^a-z0-9æøå]+/g, ""); }

  function initPalette() {
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || "");
    var hint = isMac ? "⌘K" : "Ctrl K";

    var opener = document.querySelector("[data-palette-open]");
    if (opener) opener.querySelector("kbd").textContent = hint;

    var items = [{ title: "Home", meta: "", href: BASE + "index.html" }].concat(
      PROJECTS.map(function (p) {
        return { title: p.title, meta: p.category || "", href: projectHref(p.slug), text: fold(p.title + " " + (p.category || "") + " " + (p.tagline || "")) };
      })
    );

    var box = el(
      '<div class="palette" hidden role="dialog" aria-modal="true" aria-label="Jump to a project">' +
        '<div class="palette__panel">' +
          '<input class="palette__input" type="text" autocomplete="off" spellcheck="false" placeholder="Jump to a project…" aria-label="Search projects" role="combobox" aria-expanded="true" aria-controls="paletteList">' +
          '<ul class="palette__list" id="paletteList" role="listbox"></ul>' +
          '<div class="palette__foot t-label"><span>↑↓ move</span><span>↵ open</span><span>esc close</span></div>' +
        "</div>" +
      "</div>"
    );
    document.body.appendChild(box);
    var input = box.querySelector("input"), list = box.querySelector("ul");
    var filtered = items, active = 0, lastFocus = null;

    function render() {
      input.setAttribute("aria-activedescendant", filtered.length ? "palette-opt-" + active : "");
      list.innerHTML = filtered.map(function (it, i) {
        return '<li role="option" id="palette-opt-' + i + '" aria-selected="' + (i === active) + '" data-i="' + i + '">' +
          '<a href="' + esc(it.href) + '" tabindex="-1"><span>' + esc(it.title) + "</span>" +
          (it.meta ? '<span class="palette__meta">' + esc(it.meta) + "</span>" : "") + "</a></li>";
      }).join("") || '<li class="palette__empty">No match</li>';
    }
    function filter() {
      var q = fold(input.value);
      filtered = q ? items.filter(function (it) { return (it.text || fold(it.title)).indexOf(q) !== -1; }) : items;
      active = 0; render();
    }
    function open() {
      lastFocus = document.activeElement;
      box.hidden = false; document.body.setAttribute("data-lock", "true");
      input.value = ""; filter(); input.focus();
    }
    function close() {
      box.hidden = true; document.body.removeAttribute("data-lock");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function go() { var it = filtered[active]; if (it) location.href = it.href; }

    input.addEventListener("input", filter);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { active = Math.min(active + 1, filtered.length - 1); render(); e.preventDefault(); }
      if (e.key === "ArrowUp")   { active = Math.max(active - 1, 0); render(); e.preventDefault(); }
      if (e.key === "Enter")     { go(); e.preventDefault(); }
      if (e.key === "Escape")    { close(); e.preventDefault(); }
      if (e.key === "Tab")       { e.preventDefault(); }   /* the input is the only stop; nothing behind the overlay */
    });
    list.addEventListener("mousemove", function (e) {
      var li = e.target.closest("[data-i]"); if (!li) return;
      var i = parseInt(li.getAttribute("data-i"), 10); if (i !== active) { active = i; render(); }
    });
    box.addEventListener("click", function (e) { if (e.target === box) close(); });
    if (opener) opener.addEventListener("click", open);

    var slug = document.body.getAttribute("data-slug");
    var idx = slug ? indexOfSlug(slug) : -1;

    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || "")) || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault(); if (box.hidden) open(); else close(); return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (idx >= 0 && e.key === "[" && PROJECTS[idx - 1]) location.href = projectHref(PROJECTS[idx - 1].slug);
      if (idx >= 0 && e.key === "]" && PROJECTS[idx + 1]) location.href = projectHref(PROJECTS[idx + 1].slug);
    });
  }

  /* --- local time ---------------------------------------------------------- */

  function initClock() {
    var el = document.querySelector("[data-local-time]");
    if (!el || !window.Intl) return;
    var fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: SITE.timeZone || "Europe/Oslo" });
    function tick() { el.textContent = fmt.format(new Date()); }
    tick(); setInterval(tick, 30000);
  }

  /* --- lightbox ---------------------------------------------------------- */

  /* Gallery clips: play while at least a third is on screen, pause otherwise.
     Under reduced motion they stay on their poster with controls instead. */
  function initClips() {
    var clips = [].slice.call(document.querySelectorAll("video[data-clip]"));
    if (!clips.length) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) {
      clips.forEach(function (v) { v.controls = true; });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.33 });
    clips.forEach(function (v) { io.observe(v); });
  }

  function initLightbox() {
    var items = [].slice.call(document.querySelectorAll("[data-lightbox]"));
    if (!items.length) return;

    var p = PROJECTS[indexOfSlug(document.body.getAttribute("data-slug"))];
    if (!p) return;
    var stills = p.gallery.filter(function (g) { return !g.video; });

    var box = el(
      '<div class="lightbox" data-open="false" role="dialog" aria-modal="true" aria-label="Image viewer">' +
        '<button class="lightbox__close" type="button">Close ✕</button>' +
        '<button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="Previous image">‹</button>' +
        '<button class="lightbox__nav lightbox__nav--next" type="button" aria-label="Next image">›</button>' +
        '<p class="lightbox__caption"></p>' +
      "</div>"
    );

    /* The image element is built here rather than written into the markup
       above, so the page never carries an <img> with no source. */
    var img = document.createElement("img");
    img.alt = "";
    box.insertBefore(img, box.querySelector(".lightbox__caption"));
    document.body.appendChild(box);
    var caption = box.querySelector(".lightbox__caption");
    var current = 0;
    var lastFocus = null;

    function show(i) {
      var n = stills.length;
      current = (i + n) % n;
      var g = stills[current];
      img.src = url(g.src);
      img.alt = plain(g.alt);
      caption.textContent = (plain(g.caption) ? plain(g.caption) + "  ·  " : "") + (current + 1) + " / " + n;
    }

    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      box.setAttribute("data-open", "true");
      document.body.setAttribute("data-lock", "true");
      box.querySelector(".lightbox__close").focus();
    }

    function close() {
      box.setAttribute("data-open", "false");
      document.body.removeAttribute("data-lock");
      if (lastFocus) lastFocus.focus();
    }

    items.forEach(function (item) {
      item.addEventListener("click", function () {
        open(parseInt(item.getAttribute("data-lightbox"), 10));
      });
    });

    box.querySelector(".lightbox__close").addEventListener("click", close);
    box.querySelector(".lightbox__nav--prev").addEventListener("click", function () { show(current - 1); });
    box.querySelector(".lightbox__nav--next").addEventListener("click", function () { show(current + 1); });

    box.addEventListener("click", function (e) { if (e.target === box) close(); });

    /* Keep tabbing inside the dialog while it is open. */
    box.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var focusable = box.querySelectorAll("button");
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    document.addEventListener("keydown", function (e) {
      if (box.getAttribute("data-open") !== "true") return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
  }

  /* --- wordmark toy ------------------------------------------------------
     Click a letter: it pops and moves to the next colour in a small set, and
     its neighbours ripple. Colours are remembered in localStorage so your
     colouring survives between pages and visits. Purely decorative — no
     focus, no announcements.
     ----------------------------------------------------------------------- */

  function initWordmark() {
    var marks = document.querySelectorAll("[data-mark]");
    if (!marks.length) return;

    var STEPS = 5;                       /* colour states 0..STEPS (0 = default) */
    var KEY = "swl-mark";
    var state = {};
    try { state = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}

    function apply() {
      marks.forEach(function (m) {
        m.querySelectorAll(".mark__letter").forEach(function (l) {
          var v = state[l.getAttribute("data-letter")] || 0;
          if (v) l.setAttribute("data-tone", v); else l.removeAttribute("data-tone");
        });
      });
    }

    function pop(el, delay) {
      if (reduceMotion) return;
      el.classList.remove("is-pop");
      setTimeout(function () {
        void el.offsetWidth;             /* restart the animation */
        el.classList.add("is-pop");
      }, delay);
    }

    marks.forEach(function (m) {
      m.addEventListener("click", function (e) {
        var letter = e.target.closest(".mark__letter");
        if (!letter) return;
        var i = letter.getAttribute("data-letter");
        state[i] = ((state[i] || 0) + 1) % (STEPS + 1);
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (err) {}
        apply();

        /* Ripple outward from the clicked letter, in every copy of the mark. */
        marks.forEach(function (mm) {
          var all = [].slice.call(mm.querySelectorAll(".mark__letter"));
          var at = all.indexOf(mm.querySelector('[data-letter="' + i + '"]'));
          all.forEach(function (l, j) { pop(l, Math.abs(j - at) * 45); });
        });
      });
    });

    apply();
  }

  /* --- motion ------------------------------------------------------------
     Two placements of one idea: a clip reveal. The hero plays it on load;
     each render plays it once as it enters view. Nothing else animates on
     scroll — state changes (hover, focus) carry the rest.
     ----------------------------------------------------------------------- */

  function initMotion() {
    if (reduceMotion) return;

    /* Opt the hero in only after the fonts are ready, so the entrance does
       not play against a fallback face and then reflow. */
    var start = function () { document.body.setAttribute("data-anim", "on"); };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(start);
      setTimeout(start, 600); /* never let a font stall block the entrance */
    } else {
      start();
    }

    var wipes = document.querySelectorAll("[data-wipe]");
    if (!wipes.length) return;

    if (!("IntersectionObserver" in window)) {
      wipes.forEach(function (n) { n.setAttribute("data-wipe", "in"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.setAttribute("data-wipe", "in");
        io.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });

    wipes.forEach(function (n) { io.observe(n); });
  }

  /* --- music player ------------------------------------------------------
     One sidebar UI, two sources behind it:

       SoundCloud  — window.SOUNDCLOUD.url is a track or playlist. A hidden
                     SoundCloud widget is created on the FIRST press of play
                     and driven through its Widget API, so the visible controls
                     stay ours and nothing from SoundCloud (script, iframe,
                     cookies) is requested until the visitor asks for music.
       Files       — window.TRACKS lists self-hosted audio, played through a
                     plain <audio> element with preload="none".

     Track, position and play state persist in sessionStorage so moving
     between pages picks up where the visitor left off. Browsers only allow
     audio to resume without a gesture once the visitor has interacted with
     the site; a refused resume simply shows paused at the right position.
     ----------------------------------------------------------------------- */

  var PLAYER_KEY = "swl-player";

  function fmtTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function readPlayerState() {
    try { return JSON.parse(sessionStorage.getItem(PLAYER_KEY) || "null"); } catch (e) { return null; }
  }
  function writePlayerState(obj) {
    try { sessionStorage.setItem(PLAYER_KEY, JSON.stringify(obj)); } catch (e) { /* storage unavailable */ }
  }

  /* Builds the sidebar markup and returns the UI handle the sources drive. */
  function buildPlayerUI(mount, topBtn, label, count, hasControls, emptyNote) {
    mount.outerHTML =
      '<div class="player" id="player" data-state="paused">' +
        '<div class="player__head">' +
          '<span class="t-label">Now playing</span>' +
          '<span class="player__index t-data"><span data-idx>01</span> / <span data-count>' +
            num(Math.max(count, 1) - 1) + "</span></span>" +
        "</div>" +
        '<div class="player__track">' +
          "<div>" +
            '<span class="player__title" data-title aria-live="polite">' + val(label.title) + "</span>" +
            '<span class="player__artist" data-artist>' + esc(label.artist || "") + "</span>" +
          "</div>" +
        "</div>" +
        (hasControls
          ? '<div class="player__bar" data-bar role="slider" tabindex="0" aria-label="Seek"' +
              ' aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
              '<span class="player__fill" data-fill></span>' +
              '<span class="player__knob" data-knob></span>' +
            "</div>" +
            '<div class="player__row">' +
              '<span class="player__time t-data"><span data-cur>0:00</span> / <span data-dur>0:00</span></span>' +
              '<div class="player__controls">' +
                '<button class="player__btn" type="button" data-prev aria-label="Previous track">' + ICON.prev + "</button>" +
                '<button class="player__btn player__btn--main" type="button" data-toggle aria-label="Play">' +
                  ICON.play + ICON.pause + "</button>" +
                '<button class="player__btn" type="button" data-next aria-label="Next track">' + ICON.next + "</button>" +
              "</div>" +
            "</div>" +
            (label.credit ? '<span class="player__credit">' + label.credit + "</span>" : "")
          : '<p class="player__empty"><span class="todo">TODO</span> ' + esc(emptyNote) + "</p>"
        ) +
      "</div>";

    var root = document.getElementById("player");
    var q = function (sel) { return root.querySelector(sel); };

    /* Artwork is created here, not in the markup, so the page never carries
       an <img> without a source. It stays hidden until a source provides one. */
    var track = q(".player__track");
    if (track) {
      var artEl = document.createElement("img");
      artEl.className = "player__art"; artEl.setAttribute("data-art", ""); artEl.alt = ""; artEl.hidden = true;
      track.insertBefore(artEl, track.firstChild);
    }

    var ui = {
      root: root,
      bar: q("[data-bar]"), toggle: q("[data-toggle]"), prev: q("[data-prev]"), next: q("[data-next]"),
      setState: function (state) {           /* "playing" | "paused" | "loading" */
        root.setAttribute("data-state", state);
        if (ui.toggle) ui.toggle.setAttribute("aria-label", state === "playing" ? "Pause" : "Play");
        if (topBtn) { topBtn.hidden = false; topBtn.setAttribute("data-state", state); }
      },
      setTrack: function (t) {
        if (t.index !== undefined) q("[data-idx]").textContent = num(t.index);
        if (t.count) q("[data-count]").textContent = num(t.count - 1);
        if (t.title !== undefined) q("[data-title]").innerHTML = val(t.title);
        if (t.artist !== undefined) q("[data-artist]").textContent = t.artist || "";
        var art = q("[data-art]");
        if (t.art) { art.src = t.art; art.hidden = false; } else if (t.art === null) { art.hidden = true; }
      },
      setProgress: function (cur, dur) {
        var frac = dur > 0 ? Math.max(0, Math.min(1, cur / dur)) : 0;
        q("[data-fill]").style.setProperty("--p", String(frac));
        q("[data-knob]").style.setProperty("--progress", (frac * 100) + "%");
        ui.bar.setAttribute("aria-valuenow", Math.round(frac * 100));
        ui.bar.setAttribute("aria-valuetext", fmtTime(cur) + " of " + fmtTime(dur));
        q("[data-cur]").textContent = fmtTime(cur);
        q("[data-dur]").textContent = fmtTime(dur);
      },
      error: function (msg) {
        q("[data-title]").innerHTML = '<span class="notice">' + esc(msg) + "</span>";
        ui.setState("paused");
      }
    };
    return ui;
  }

  /* Wires the transport controls to a source that exposes
     toggle / prev / next / seekFraction / nudge. */
  function wireTransport(ui, topBtn, src) {
    ui.toggle.addEventListener("click", src.toggle);
    ui.prev.addEventListener("click", src.prev);
    ui.next.addEventListener("click", src.next);
    if (topBtn) topBtn.addEventListener("click", src.toggle);

    var bar = ui.bar, dragging = false;
    function frac(e) { var r = bar.getBoundingClientRect(); return (e.clientX - r.left) / r.width; }
    bar.addEventListener("pointerdown", function (e) {
      dragging = true; src.seekFraction(frac(e));
      try { bar.setPointerCapture(e.pointerId); } catch (err) { /* capture is a nicety */ }
    });
    bar.addEventListener("pointermove", function (e) { if (dragging) src.seekFraction(frac(e)); });
    bar.addEventListener("pointerup", function () { dragging = false; });
    bar.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { src.nudge(5); e.preventDefault(); }
      if (e.key === "ArrowLeft")  { src.nudge(-5); e.preventDefault(); }
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); src.toggle(); }
    });
  }

  /* --- source: SoundCloud -------------------------------------------- */

  function soundcloudSource(cfg, ui) {
    var widget = null, loading = false, queue = [];
    var index = 0, count = 0, duration = 0, position = 0, playing = false;
    var pendingSeek = 0, pendingSkip = -1, lastSave = 0;

    function save() {
      writePlayerState({ src: "sc", i: index, t: position, p: playing, count: count,
        title: ui.root.querySelector("[data-title]").textContent,
        artist: ui.root.querySelector("[data-artist]").textContent,
        art: ui.root.querySelector("[data-art]").getAttribute("src") || "" });
    }

    function readTrack() {
      widget.getCurrentSoundIndex(function (i) {
        index = i || 0;
        widget.getCurrentSound(function (snd) {
          if (!snd) return;
          duration = (snd.duration || 0) / 1000;
          ui.setTrack({
            index: index, count: count, title: snd.title || "",
            artist: (snd.user && snd.user.username) || cfg.artist || "",
            art: snd.artwork_url ? snd.artwork_url.replace("-large", "-t200x200") : null
          });
          ui.setProgress(position, duration);
          save();
        });
      });
    }

    /* Creates the hidden widget the first time it is needed. */
    function ensure(cb) {
      if (widget) return cb();
      queue.push(cb);
      if (loading) return;
      loading = true;
      ui.setState("loading");

      var iframe = document.createElement("iframe");
      iframe.title = "SoundCloud player";
      iframe.setAttribute("allow", "autoplay");
      iframe.setAttribute("aria-hidden", "true");
      iframe.tabIndex = -1;
      iframe.style.cssText = "position:fixed;left:-1px;top:-1px;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
      iframe.src = "https://w.soundcloud.com/player/?url=" + encodeURIComponent(cfg.url) +
        "&auto_play=false&hide_related=true&show_comments=false&show_teaser=false" +
        "&visual=false&show_artwork=false&buying=false&sharing=false&download=false";
      document.body.appendChild(iframe);

      var script = document.createElement("script");
      script.src = "https://w.soundcloud.com/player/api.js";
      script.onerror = function () {
        loading = false; queue = [];
        ui.error("Couldn\u2019t reach SoundCloud \u2014 try again.");
      };
      script.onload = function () {
        var w = window.SC.Widget(iframe), E = window.SC.Widget.Events;
        w.bind(E.READY, function () {
          widget = w;
          w.getSounds(function (sounds) { count = (sounds && sounds.length) || 1; readTrack(); });
          w.bind(E.PLAY, function () {
            document.dispatchEvent(new CustomEvent("swl-audio", { detail: { from: "bar" } }));
            playing = true; ui.setState("playing");
            if (pendingSeek > 0) { w.seekTo(pendingSeek * 1000); pendingSeek = 0; }
            readTrack();
          });
          w.bind(E.PAUSE, function () { playing = false; ui.setState("paused"); save(); });
          w.bind(E.FINISH, function () { playing = false; position = 0; save(); });
          w.bind(E.PLAY_PROGRESS, function (e) {
            position = (e.currentPosition || 0) / 1000;
            ui.setProgress(position, duration);
            var now = Date.now(); if (now - lastSave > 1000) { lastSave = now; save(); }
          });
          w.bind(E.ERROR, function () { ui.error("This track couldn\u2019t be played."); });
          loading = false;
          var q = queue; queue = []; q.forEach(function (fn) { fn(); });
        });
      };
      document.head.appendChild(script);
    }

    /* The widget re-asserts play for a moment after a seek, which can swallow
       a pause issued in that window. Confirm, and repeat once if ignored. */
    function pauseFirmly() {
      widget.pause();
      setTimeout(function () {
        widget.isPaused(function (isP) { if (!isP && playing) widget.pause(); });
      }, 600);
    }

    document.addEventListener("swl-audio", function (e) {
      if (e.detail && e.detail.from !== "bar" && widget && playing) pauseFirmly();
    });

    var api = {
      toggle: function () {
        ensure(function () {
          if (playing) { pauseFirmly(); return; }
          /* skip() also plays, but only means something in a playlist: for the
             first track, or a link to a single track, just play */
          var i = pendingSkip; pendingSkip = -1;
          if (i > 0) widget.skip(i); else widget.play();
        });
      },
      prev: function () { ensure(function () { if (position > 3) widget.seekTo(0); else widget.prev(); }); },
      next: function () { ensure(function () { widget.next(); }); },
      seekFraction: function (f) { if (widget && duration) widget.seekTo(Math.max(0, Math.min(1, f)) * duration * 1000); },
      nudge: function (s) { if (widget) widget.seekTo(Math.max(0, (position + s)) * 1000); }
    };

    /* Show the last-known track before anything has loaded. */
    var saved = readPlayerState();
    if (saved && saved.src === "sc") {
      pendingSkip = saved.i || 0; pendingSeek = saved.t || 0; count = saved.count || 0; index = pendingSkip;
      ui.setTrack({ index: index, count: count, title: saved.title || cfg.title, artist: saved.artist || cfg.artist, art: saved.art || null });
      ui.setProgress(pendingSeek, 0);
      ui.setState("paused");
      /* A page-to-page resume: try, and accept a refusal quietly. */
      if (saved.p && cfg.resume !== false) api.toggle();
    }
    return api;
  }

  /* --- source: self-hosted files ------------------------------------- */

  function fileSource(list, ui) {
    var audio = document.createElement("audio");
    audio.preload = "none";
    document.body.appendChild(audio);
    var i = 0, lastSave = 0;

    function save() {
      writePlayerState({ src: "files", i: i, t: audio.currentTime || 0, p: !audio.paused });
    }
    function load(n, seekTo) {
      i = (n + list.length) % list.length;
      var t = list[i];
      audio.src = url(t.src);
      ui.setTrack({ index: i, count: list.length, title: t.title, artist: t.artist || "", art: null });
      ui.setProgress(0, 0);
      if (seekTo) {
        audio.addEventListener("loadedmetadata", function once() {
          audio.removeEventListener("loadedmetadata", once);
          audio.currentTime = Math.min(seekTo, audio.duration || seekTo);
        });
      }
    }
    function play() { var p = audio.play(); if (p && p.catch) p.catch(function () { ui.setState("paused"); }); }

    audio.addEventListener("play",  function () { ui.setState("playing"); save(); document.dispatchEvent(new CustomEvent("swl-audio", { detail: { from: "bar" } })); });
    document.addEventListener("swl-audio", function (e) { if (e.detail && e.detail.from !== "bar" && !audio.paused) audio.pause(); });
    audio.addEventListener("pause", function () { ui.setState("paused");  save(); });
    audio.addEventListener("ended", function () { load(i + 1); play(); save(); });
    audio.addEventListener("loadedmetadata", function () { ui.setProgress(audio.currentTime, audio.duration); });
    audio.addEventListener("timeupdate", function () {
      if (!isFinite(audio.duration)) return;
      ui.setProgress(audio.currentTime, audio.duration);
      var now = Date.now(); if (now - lastSave > 1000) { lastSave = now; save(); }
    });
    audio.addEventListener("error", function () { ui.error("This track couldn\u2019t be loaded."); });
    window.addEventListener("pagehide", save);

    var api = {
      toggle: function () { if (audio.paused) play(); else audio.pause(); },
      prev: function () { if (audio.currentTime > 3) { audio.currentTime = 0; return; } var was = !audio.paused; load(i - 1); if (was) play(); save(); },
      next: function () { var was = !audio.paused; load(i + 1); if (was) play(); save(); },
      seekFraction: function (f) { if (isFinite(audio.duration)) audio.currentTime = Math.max(0, Math.min(1, f)) * audio.duration; },
      nudge: function (s) { audio.currentTime = Math.max(0, audio.currentTime + s); }
    };

    var saved = readPlayerState();
    if (saved && saved.src === "files" && typeof saved.i === "number" && saved.i < list.length) {
      load(saved.i, saved.t || 0);
      if (saved.p) { ui.setState("playing"); play(); } else ui.setState("paused");
    } else {
      load(0);
    }
    return api;
  }

  /* --- player boot ------------------------------------------------------- */

  function initPlayer() {
    var mount = document.getElementById("player");
    var topBtn = document.getElementById("topbarPlay");
    if (!mount) return;

    var sc = window.SOUNDCLOUD || null;
    var scReady = sc && sc.url && !isTodo(sc.url);
    var tracks = (window.TRACKS || []).filter(function (t) { return t && t.src; });
    var files = tracks.filter(function (t) { return !isTodo(t.src); });

    if (!sc && !tracks.length) { mount.remove(); return; }
    if (!DRAFT && !scReady && !files.length) { mount.remove(); return; }

    if (scReady) {
      var ui = buildPlayerUI(mount, topBtn,
        { title: sc.title || "SoundCloud", artist: sc.artist || "",
          credit: 'Streams via <a href="' + esc(sc.url) + '" target="_blank" rel="noopener noreferrer">SoundCloud</a>' },
        sc.count || 1, true);
      wireTransport(ui, topBtn, soundcloudSource(sc, ui));
      return;
    }

    if (files.length) {
      var ui2 = buildPlayerUI(mount, topBtn, { title: files[0].title, artist: files[0].artist }, files.length, true);
      wireTransport(ui2, topBtn, fileSource(files, ui2));
      return;
    }

    buildPlayerUI(mount, topBtn,
      { title: (tracks[0] && tracks[0].title) || "TODO — track title", artist: (tracks[0] && tracks[0].artist) || "" },
      tracks.length, false,
      sc ? "Set SOUNDCLOUD.url in projects.js, or add files to assets/audio/."
         : "Add files to assets/audio/ and list them in projects.js.");
  }

  /* --- boot -------------------------------------------------------------- */

  if (DRAFT) document.body.setAttribute("data-draft", "1");
  else document.querySelectorAll("[data-draft-only]").forEach(function (n) { n.remove(); });

  buildNav();
  buildHomeList();
  buildMusic();
  initMusicViz();
  buildComedy();
  buildArtstation();
  buildContact();
  buildProjectPage();
  buildFooter();
  initEmbeds();
  initLightbox();
  initClips();
  initPlayer();
  (function () {
    var dock = document.getElementById("dock");
    if (dock && !document.getElementById("player")) dock.remove();
    else if (dock) document.body.setAttribute("data-dock", "1");
  })();
  initWordmark();
  initCompare();
  initSpin();
  initConfigurator();
  initTheme();
  initTrackSwitch();
  jsonLd(document.body.getAttribute("data-slug"));

  /* Phones show the index as a strip you swipe; start it at the current page's column. */
  (function () {
    var strip = document.querySelector(".cats__inner");
    var here = strip && strip.querySelector('[aria-current="page"]');
    if (!here || strip.scrollWidth <= strip.clientWidth) return;
    var group = here.closest(".cats__group");
    strip.scrollLeft = Math.max(0, group.offsetLeft - strip.offsetLeft - parseFloat(getComputedStyle(strip).paddingLeft));
  })();

  /* A link like index.html#cat-music points at a section this script just
     built; the browser may have looked for it before it existed. Land there. */
  if (location.hash.length > 1 && !/^#cfg=/.test(location.hash)) {
    var hashTarget = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (hashTarget) hashTarget.scrollIntoView({ block: "start", behavior: "instant" });
  }
  initPalette();
  initClock();
  initMotion();
})();
