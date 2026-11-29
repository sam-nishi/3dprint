/* LayerForge 3D — blog engine (client-side, GitHub Pages friendly)
   Renders posts from posts.json. posts.json is the single source of truth;
   the GitHub Action in .github/workflows/sync-blog.yml regenerates it from
   the Google Sheet, so publishing a post = adding a row to the sheet. */
(function () {
  "use strict";

  var SITE_NAME = "LayerForge 3D";

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }

  /* ---- Tiny, safe markdown renderer -------------------------------------- */
  function renderMarkdown(md) {
    var lines = String(md).split(/\r?\n/);
    var out = [];
    var i = 0, m;

    function inline(t) {
      t = esc(t);
      t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      t = t.replace(/\*(.+?)\*/g, "<em>$1</em>");
      t = t.replace(/`(.+?)`/g, "<code>$1</code>");
      t = t.replace(/\[(.+?)\]\((https?:[^)\s]+)\)/g,
        '<a href="$2" rel="noopener">$1</a>');
      return t;
    }

    while (i < lines.length) {
      var line = lines[i];

      // blank
      if (!line.trim()) { i++; continue; }

      // table block: | a | b | followed by |---|
      if (/^\s*\|/.test(line) && i + 1 < lines.length &&
          /^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1])) {
        var header = line.split("|").slice(1, -1).map(function (s) { return s.trim(); });
        // if line ends without trailing |, keep last cell
        if (line.trim().charAt(line.trim().length - 1) !== "|") header.push(line.split("|").pop().trim());
        i += 2;
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) {
          var cells = lines[i].split("|").slice(1, -1).map(function (s) { return s.trim(); });
          rows.push(cells);
          i++;
        }
        var html = '<div class="table-wrap"><table><thead><tr>';
        header.forEach(function (h) { html += "<th>" + inline(h) + "</th>"; });
        html += "</tr></thead><tbody>";
        rows.forEach(function (r) {
          html += "<tr>";
          for (var c = 0; c < header.length; c++) html += "<td>" + inline(r[c] || "") + "</td>";
          html += "</tr>";
        });
        html += "</tbody></table></div>";
        out.push(html);
        continue;
      }

      // headings
      if ((m = line.match(/^###\s+(.*)$/))) { out.push("<h3>" + inline(m[1]) + "</h3>"); i++; continue; }
      if ((m = line.match(/^##\s+(.*)$/)))  { out.push("<h2>" + inline(m[1]) + "</h2>"); i++; continue; }

      // blockquote (consume consecutive >)
      if ((m = line.match(/^>\s?(.*)$/))) {
        var q = [];
        while (i < lines.length && (m = lines[i].match(/^>\s?(.*)$/))) { q.push(m[1]); i++; }
        out.push("<blockquote>" + inline(q.join(" ")) + "</blockquote>");
        continue;
      }

      // unordered list
      if ((m = line.match(/^[-*]\s+(.*)$/))) {
        var ul = [];
        while (i < lines.length && (m = lines[i].match(/^[-*]\s+(.*)$/))) { ul.push("<li>" + inline(m[1]) + "</li>"); i++; }
        out.push("<ul>" + ul.join("") + "</ul>");
        continue;
      }

      // ordered list
      if ((m = line.match(/^\d+\.\s+(.*)$/))) {
        var ol = [];
        while (i < lines.length && (m = lines[i].match(/^\d+\.\s+(.*)$/))) { ol.push("<li>" + inline(m[1]) + "</li>"); i++; }
        out.push("<ol>" + ol.join("") + "</ol>");
        continue;
      }

      // paragraph (consume consecutive non-special lines)
      var para = [];
      while (i < lines.length && lines[i].trim() &&
             !/^(#{2,3}\s|[-*]\s|\d+\.\s|>|\|)/.test(lines[i])) {
        para.push(lines[i]); i++;
      }
      out.push("<p>" + inline(para.join(" ")) + "</p>");
    }
    return out.join("\n");
  }

  /* ---- Loader -------------------------------------------------------------- */
  fetch("posts.json").then(function (r) {
    if (!r.ok) throw new Error("posts.json missing");
    return r.json();
  }).then(function (data) {
    var posts = (data.posts || []).slice().sort(function (a, b) {
      return b.date < a.date ? -1 : b.date > a.date ? 1 : 0;
    });

    if (document.body.dataset.blogPage === "list") renderList(posts);
    if (document.body.dataset.blogPage === "post") renderPost(posts);
  }).catch(function (err) {
    var target = document.querySelector(".blog-grid") || document.querySelector(".article-body");
    if (target) target.innerHTML =
      "<p>Posts could not be loaded. Please refresh, or email us if it persists.</p>";
    console.error("blog.js:", err);
  });

  /* ---- Blog listing -------------------------------------------------------- */
  function renderList(posts) {
    var grid = document.querySelector(".blog-grid");
    if (!grid) return;
    posts.forEach(function (p) {
      var card = el("article", "post-card reveal");
      card.innerHTML =
        '<a href="post.html?slug=' + encodeURIComponent(p.slug) + '" aria-label="' + esc(p.title) + '">' +
          '<img src="' + esc(p.cover) + '" alt="' + esc(p.title) + '" loading="lazy" width="640" height="360">' +
        "</a>" +
        '<div class="post-card-body">' +
          '<div class="post-meta">' + fmtDate(p.date) + "</div>" +
          "<h3><a href=\"post.html?slug=" + encodeURIComponent(p.slug) + "\">" + esc(p.title) + "</a></h3>" +
          "<p>" + esc(p.excerpt) + "</p>" +
          '<div class="post-tags">' + p.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>" +
        "</div>";
      grid.appendChild(card);
    });
    // trigger reveal for freshly added cards
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); }
        });
      }, { threshold: 0.1 });
      grid.querySelectorAll(".reveal").forEach(function (c) { io.observe(c); });
    } else {
      grid.querySelectorAll(".reveal").forEach(function (c) { c.classList.add("in-view"); });
    }
  }

  /* ---- Single post --------------------------------------------------------- */
  function renderPost(posts) {
    var slug = new URLSearchParams(location.search).get("slug");
    var post = posts.find(function (p) { return p.slug === slug; }) || posts[0];
    if (!post) return;

    var h1 = document.querySelector(".article-title");
    var meta = document.querySelector(".article-meta");
    var body = document.querySelector(".article-body");
    var cover = document.querySelector(".article-cover");

    if (h1) h1.textContent = post.title;
    if (meta) meta.textContent = fmtDate(post.date) + " · " + SITE_NAME;
    if (cover) { cover.src = post.cover; cover.alt = post.title; }
    if (body) body.innerHTML = renderMarkdown(post.body);

    document.title = post.title + " | " + SITE_NAME;

    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", post.excerpt);

    // dynamic JSON-LD for the article
    var ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      datePublished: post.date,
      description: post.excerpt,
      image: post.cover,
      author: { "@type": "Organization", name: SITE_NAME },
      publisher: { "@type": "Organization", name: SITE_NAME }
    });
    document.head.appendChild(ld);

    // related posts (same tag)
    var rel = document.querySelector(".related-grid");
    if (rel) {
      var related = posts.filter(function (p) { return p.slug !== post.slug; }).slice(0, 3);
      related.forEach(function (p) {
        var card = el("article", "post-card");
        card.innerHTML =
          '<a href="post.html?slug=' + encodeURIComponent(p.slug) + '">' +
            '<img src="' + esc(p.cover) + '" alt="' + esc(p.title) + '" loading="lazy" width="640" height="360">' +
          "</a>" +
          '<div class="post-card-body">' +
            '<div class="post-meta">' + fmtDate(p.date) + "</div>" +
            "<h3><a href=\"post.html?slug=" + encodeURIComponent(p.slug) + "\">" + esc(p.title) + "</a></h3>" +
          "</div>";
        rel.appendChild(card);
      });
    }
  }
})();
