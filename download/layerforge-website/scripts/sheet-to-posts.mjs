#!/usr/bin/env node
/**
 * LayerForge 3D — Google Sheet -> posts.json converter
 * ------------------------------------------------------
 * Used by .github/workflows/sync-blog.yml, but also runnable by hand:
 *
 *   node scripts/sheet-to-posts.mjs "https://docs.google.com/spreadsheets/d/e/.../pub?output=csv" [posts.json]
 *
 * Expected sheet columns (header row, order matters, case-insensitive):
 *   status | slug | title | date | tags | cover | excerpt | body
 *
 *   - status:   "published" or "draft". Drafts are skipped.
 *   - slug:     URL slug, e.g. "pla-vs-petg-guide". Duplicates are dropped.
 *   - date:     YYYY-MM-DD
 *   - tags:     separated by ";" or ","  e.g. "Materials; Guides"
 *   - cover:    path relative to site root, e.g. "assets/img/blog-filaments.jpg"
 *               (or a full https:// URL)
 *   - body:     lightweight markdown: ## / ### headings, **bold**, - lists,
 *               1. lists, > quotes, | tables |, links [text](url)
 *
 * The output is written to posts.json (or the second argument), which
 * js/blog.js renders on the live site. Rows are sorted newest date first.
 */

import { writeFileSync, readFileSync, existsSync } from "node:fs";

const SOURCE = process.argv[2];
const OUTPUT = process.argv[3] || "posts.json";

if (!SOURCE) {
  console.error("Usage: node scripts/sheet-to-posts.mjs <sheet-csv-url-or-file> [posts.json]");
  process.exit(1);
}

/** Minimal but correct CSV parser (handles quotes, CRLF, embedded newlines). */
function parseCSV(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field); field = "";
    } else if (c === "\n") {
      row.push(field); rows.push(row); row = []; field = "";
    } else if (c === "\r") {
      /* skip — handled by the \n that follows */
    } else {
      field += c;
    }
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows.filter(r => r.some(cell => cell.trim() !== ""));
}

async function loadCSV(source) {
  if (/^https?:\/\//.test(source)) {
    const res = await fetch(source, { redirect: "follow" });
    if (!res.ok) throw new Error(`Fetching sheet failed: HTTP ${res.status}`);
    return res.text();
  }
  return readFileSync(source, "utf8");
}

const REQUIRED = ["slug", "title", "date", "body"];

function main() {
  return loadCSV(SOURCE).then(csv => {
    const table = parseCSV(csv);
    if (!table.length) throw new Error("Sheet is empty");

    const header = table[0].map(h => h.trim().toLowerCase());
    const col = name => header.indexOf(name);
    for (const req of REQUIRED) {
      if (col(req) === -1) throw new Error(`Sheet is missing the "${req}" column. Found: ${header.join(", ")}`);
    }
    const cStatus = col("status"), cSlug = col("slug"), cTitle = col("title"),
          cDate = col("date"), cTags = col("tags"), cCover = col("cover"),
          cExcerpt = col("excerpt"), cBody = col("body");

    const seen = new Set();
    const posts = [];

    for (let i = 1; i < table.length; i++) {
      const r = table[i];
      const status = (r[cStatus] || "").trim().toLowerCase();
      if (cStatus !== -1 && status && status !== "published") continue; // draft row
      const slug = (r[cSlug] || "").trim();
      const title = (r[cTitle] || "").trim();
      const date = (r[cDate] || "").trim();
      if (!slug || !title || !date || seen.has(slug)) continue;

      seen.add(slug);
      posts.push({
        slug,
        title,
        date,
        tags: (r[cTags] || "").split(/[;,]/).map(t => t.trim()).filter(Boolean),
        cover: (r[cCover] || "assets/img/hero-printer.jpg").trim(),
        excerpt: (r[cExcerpt] || (r[cBody] || "").slice(0, 160) + "…").trim(),
        body: r[cBody] || ""
      });
    }

    posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    // Sanity report
    const drafts = table.length - 1 - posts.length;
    console.log(`Parsed ${posts.length} published post(s)${drafts ? `, skipped ${drafts} draft/malformed row(s)` : ""}.`);

    // Pretty print keeps git diffs readable, one commit per post row edit.
    const json = JSON.stringify({ posts }, null, 2) + "\n";

    if (existsSync(OUTPUT) && readFileSync(OUTPUT, "utf8") === json) {
      console.log("posts.json unchanged — nothing to commit.");
      process.exitCode = 2; // signal "no change" to the workflow
    } else {
      writeFileSync(OUTPUT, json);
      console.log(`Wrote ${OUTPUT} (${posts.length} posts).`);
    }
  });
}

main().catch(err => {
  console.error("sheet-to-posts failed:", err.message);
  process.exit(1);
});
