# LayerForge 3D — website

A static, GitHub Pages–ready website for a custom 3D printing business.
Plain HTML / CSS / JavaScript. No build step, no backend, no dependencies.

```
├── index.html          Homepage (layered hero, scroll animations)
├── services.html       Services + specs + FAQ
├── contact.html        Quote form (Formspree-ready)
├── blog.html           Blog listing (renders posts.json)
├── post.html           Article template (renders posts.json)
├── 404.html            Not-found page
├── posts.json          ← the blog content (single source of truth)
├── robots.txt / sitemap.xml / assets/ (img, favicon)
├── css/style.css       The whole design system
├── js/main.js          Nav, reveals, counters, layer-print effect
├── js/blog.js          Blog renderer + tiny markdown engine
├── scripts/sheet-to-posts.mjs   Google Sheet → posts.json converter
└── .github/workflows/sync-blog.yml   Auto-publish from the sheet
```

## 1. Deploy to GitHub Pages (5 minutes)

1. Create a repository (e.g. `layerforge-website`).
2. Upload everything in this folder — **including the dot-folder** `.github/`
   (zip it and unzip after upload if your file picker hides it).
3. Repo **Settings → Pages** → Source: *Deploy from a branch* →
   Branch: `main`, folder `/ (root)` → Save.
4. Your site goes live at `https://<your-username>.github.io/<repo>/`.

Custom domain (optional): add a `CNAME` file containing your domain, point its DNS
to GitHub Pages, and enable "Enforce HTTPS" in Settings → Pages.

## 2. Replace the placeholders (important for SEO!)

The site uses a placeholder domain and contact details. Find-and-replace these
across all files once you know the real ones:

| Placeholder | Where | Replace with |
|---|---|---|
| `layerforge3d.com` | canonical URLs, robots.txt, sitemap.xml, OG tags in every page | your real domain |
| `hello@layerforge3d.com` | contact.html, footers, JSON-LD | your email |
| "LayerForge 3D" | everywhere | your business name, if you change it |
| India (`"IN"`) / `address` | JSON-LD in index.html | your city + country |
| Build volume & specs | services.html specs table | your printers' real numbers |

## 3. Connect the contact form (third-party backend)

The form in `contact.html` is already wired for [Formspree](https://formspree.io)
(any similar service — Basin, Getform — works the same way):

1. Create a form at formspree.io → copy the endpoint URL.
2. In `contact.html`, replace `https://formspree.io/f/YOUR_FORM_ID` in the
   form's `action` attribute. That's it — submissions then arrive in your
   inbox through fetch, without leaving the page.

Until you do this, the form automatically falls back to a `mailto:` link, so
nothing is ever lost in the meantime.

## 4. The Google Sheets blog pipeline (auto-publish)

**Goal:** you (or an AI assistant) write a post as a row in Google Sheets, and
the website updates itself. No manual uploading, no HTML editing.

### One-time setup

1. Create a Google Sheet. Give it these columns (row 1, exact names):

   | status | slug | title | date | tags | cover | excerpt | body |
   |---|---|---|---|---|---|---|---|

   - `status` — `published` or `draft` (drafts never appear on the site)
   - `slug` — URL identifier, e.g. `pla-vs-petg-guide` (lowercase, hyphens)
   - `date` — `YYYY-MM-DD`
   - `tags` — separated by `;` e.g. `Materials; Guides`
   - `cover` — image path like `assets/img/blog-filaments.jpg` or a full URL
   - `body` — markdown-ish: `## Heading`, `### Sub`, `**bold**`,
     `- list items`, `1. numbered`, `> quote`, `[link](url)`, and
     `| col | col |` tables (with a `|---|---|` separator row)

2. **File → Share → Publish to web** → select your sheet → format **CSV** →
   Publish. Copy the URL (looks like
   `https://docs.google.com/spreadsheets/d/e/…/pub?output=csv`).

3. In your GitHub repo: **Settings → Secrets and variables → Actions →
   New repository secret** → name `SHEET_CSV_URL`, value = that URL.

4. The workflow `.github/workflows/sync-blog.yml` is already in the repo.
   It runs every 6 hours and can be triggered manually from the
   **Actions** tab → *Sync blog from Google Sheets* → *Run workflow*.

### Publishing a post after that

1. Add a row in the sheet (or ask an AI to: "write a blog post about X as a
   row for my blog sheet" and paste it in).
2. Set `status` to `published`.
3. Wait for the next workflow run (or trigger it manually).
4. The workflow converts the sheet to `posts.json`, commits it, GitHub Pages
   redeploys — post is live on the site, with tags, cover image, social tags
   and JSON-LD structured data generated automatically.

Cover images must exist in the repo (or be full https URLs). The current
starter posts reuse the images in `assets/img/`.

> **Note on blog SEO:** post pages are rendered client-side from
> `posts.json`. Google does index JavaScript-rendered pages once the blog is
> linked and crawled; if you ever want guaranteed crawl-time HTML, the same
> pipeline can be switched to a generator (Jekyll on GitHub Pages, or a tiny
> action that writes `post-<slug>.html` files) without changing the sheet.

## 5. SEO checklist (do these after going live)

- [x] Unique `<title>` + meta description on every page (already done)
- [x] Open Graph / Twitter cards (already done)
- [x] `sitemap.xml` + `robots.txt` (already done — update the domain!)
- [x] JSON-LD structured data: LocalBusiness + BlogPosting (already done)
- [ ] After replacing the domain: submit the sitemap in
      [Google Search Console](https://search.google.com/search-console)
      and [Bing Webmaster Tools](https://www.bing.com/webmasters)
- [ ] Create a [Google Business Profile](https://business.google.com) — the
      single biggest local-SEO lever for a print shop
- [ ] Blog regularly: search-traffic questions like "PLA vs PETG" are exactly
      the queries your customers type before they order parts

## 6. Design notes

- **Palette:** charcoal `#1b1e24`, warm white `#f4f2ee`, single accent —
  industrial orange `#ff6b35` ("molten filament"). Swap the accent in one
  place: the `--orange` variable at the top of `css/style.css`.
- **Type:** Archivo Black for display headlines, Space Grotesk for body.
- **The big impression:** full-screen layered hero with drifting FDM layer
  lines, giant display type, a capability marquee, sticky "how it works"
  headline, and a scroll-driven "layers print as you scroll" demo.
- **Responsive-first:** mobile nav, fluid `clamp()` typography, one-column
  layouts under 760 px. Scroll effects are gated to desktop (fine pointer,
  ≥760 px) and everything respects `prefers-reduced-motion` — phones get a
  light, fast experience, desktops get the theatre.

## 7. Custom domain DNS (optional)

For `yourdomain.com`: add a `CNAME` record pointing
`www.yourdomain.com` → `<your-username>.github.io`, and for the apex domain
use A-records to GitHub's Pages IPs (or an ALIAS/ANAME record if your DNS
provider supports it). GitHub's docs cover current IPs.
