#!/usr/bin/env node
/**
 * mobile-audit.mjs
 * ---------------------------------------------------------------------------
 * Memeriksa tampilan mobile (390 x 844) setiap halaman agar tidak ada yang
 * terpotong: overflow horizontal, teks kena ellipsis, dan konten yang
 * tertutup bottom-nav. Sekaligus menyimpan screenshot pratinjau ke
 * ./mobile-preview/.
 *
 * Pemakaian:  node scripts/mobile-audit.mjs [--keep-shots]
 * ---------------------------------------------------------------------------
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium, devices } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "mobile-preview");
const BASE_URL = process.env.AUDIT_BASE_URL ?? "http://localhost:3000";

const MOBILE = { width: 390, height: 844 };
const SCALE = 2;

const ACCOUNTS = {
  admin: { email: "admin@rucola.com", password: "rucola2026" },
  pelanggan: { email: "pelanggan@rucola.com", password: "pelanggan123" },
};

const PAGES = [
  { slug: "login", route: "/login?preview=1", role: null, label: "Halaman Login" },
  { slug: "register", route: "/register", role: null, label: "Registrasi Pelanggan" },
  { slug: "dashboard", route: "/dashboard", role: "admin", label: "Dashboard Keuangan" },
  { slug: "katalog", route: "/katalog", role: "admin", label: "Katalog Produk" },
  { slug: "order", route: "/order", role: "admin", label: "Order Baru" },
  { slug: "transaksi", route: "/transaksi", role: "admin", label: "Riwayat Transaksi" },
  { slug: "pesanan", route: "/pesanan", role: "pelanggan", label: "Pesanan Saya" },
  { slug: "profil", route: "/profil", role: "pelanggan", label: "Profil Saya" },
  { slug: "mockup", route: "/mockup", role: null, label: "Showcase Mockup" },
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function isUp() {
  try {
    const res = await fetch(`${BASE_URL}/login`, {
      redirect: "manual",
      signal: AbortSignal.timeout(3000),
    });
    return res.status > 0;
  } catch {
    return false;
  }
}

async function newContext(browser, storageState) {
  return browser.newContext({
    ...devices["iPhone 13"],
    viewport: MOBILE,
    deviceScaleFactor: SCALE,
    colorScheme: "dark",
    locale: "id-ID",
    timezoneId: "Asia/Makassar",
    storageState,
  });
}

async function loginState(browser, role) {
  const context = await newContext(browser);
  const res = await context.request.post(`${BASE_URL}/api/auth/login`, {
    data: ACCOUNTS[role],
  });
  if (!res.ok()) throw new Error(`Login ${role} gagal (HTTP ${res.status()})`);
  const state = await context.storageState();
  await context.close();
  return state;
}

/** Pemeriksaan di dalam halaman. */
const AUDIT_SCRIPT = `
(() => {
  const vw = window.innerWidth;
  const de = document.documentElement;

  const scrollableAncestor = (el) => {
    let p = el.parentElement;
    while (p) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) return p;
      p = p.parentElement;
    }
    return null;
  };
  const visible = (el, cs) =>
    cs.display !== "none" && cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.02;

  const offenders = [];
  const truncated = [];
  const clipped = [];

  for (const el of document.querySelectorAll("body *")) {
    const cs = getComputedStyle(el);
    if (!visible(el, cs)) continue;
    if (el.closest('[aria-hidden="true"]')) continue;
    if (el.closest("iframe")) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;

    const overflowRight = r.right - vw;
    const overflowLeft = -r.left;
    if (overflowRight > 1.5 || overflowLeft > 1.5) {
      if (!scrollableAncestor(el)) {
        offenders.push({
          tag: el.tagName,
          cls: String(el.className).slice(0, 110),
          text: (el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 48),
          left: Math.round(r.left),
          right: Math.round(r.right),
        });
      }
    }

    if (cs.whiteSpace === "nowrap" && cs.overflowX === "hidden") {
      const leafText = el.childElementCount === 0 ? (el.textContent || "").trim() : "";
      if (el.scrollWidth > el.clientWidth + 1 && leafText) {
        truncated.push({
          tag: el.tagName,
          cls: String(el.className).slice(0, 110),
          text: leafText.slice(0, 60),
          need: el.scrollWidth,
          have: el.clientWidth,
        });
      }
    }

    // Konten terpotong vertikal di dalam kotak ber-overflow hidden
    if (/hidden/.test(cs.overflowY) && !/(auto|scroll)/.test(cs.overflowY) && el.clientHeight > 0) {
      const hasText = (el.textContent || "").trim().length > 0;
      if (hasText && el.scrollHeight > el.clientHeight + 2) {
        clipped.push({
          tag: el.tagName,
          cls: String(el.className).slice(0, 110),
          text: (el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 48),
          need: el.scrollHeight,
          have: el.clientHeight,
        });
      }
    }
  }

  return {
    viewport: { w: vw, h: window.innerHeight },
    documentHeight: de.scrollHeight,
    documentOverflowX: de.scrollWidth - vw,
    offenders: offenders.slice(0, 20),
    offenderCount: offenders.length,
    truncated: truncated.slice(0, 20),
    truncatedCount: truncated.length,
    clipped: clipped.slice(0, 12),
    clippedCount: clipped.length,
  };
})()
`;

/** Cek konten yang tertutup bottom-nav saat posisi scroll paling bawah. */
const NAV_SCRIPT = `
(() => {
  const nav = document.querySelector("nav.fixed");
  if (!nav) return { bottomNav: false, covered: [], coveredCount: 0 };
  const navRect = nav.getBoundingClientRect();
  const main = document.querySelector("main");
  const scrollableAncestor = (el) => {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
      p = p.parentElement;
    }
    return null;
  };
  const covered = [];
  for (const el of document.querySelectorAll("main *")) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    if (el.childElementCount > 0) continue;
    if (!(el.textContent || "").trim() && el.tagName !== "BUTTON" && el.tagName !== "A") continue;
    if (scrollableAncestor(el)) continue; // dipotong oleh container scroll, bukan oleh nav
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.bottom > navRect.top + 2 && r.top < navRect.bottom) {
      covered.push({
        tag: el.tagName,
        text: (el.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 40),
        bottom: Math.round(r.bottom),
        navTop: Math.round(navRect.top),
      });
    }
  }
  return {
    bottomNav: true,
    navTop: Math.round(navRect.top),
    mainBottom: main ? Math.round(main.getBoundingClientRect().bottom) : null,
    covered: covered.slice(0, 12),
    coveredCount: covered.length,
  };
})()
`;

async function auditPage(browser, item, storageState) {
  const context = await newContext(browser, storageState);
  const tab = await context.newPage();
  await tab.goto(`${BASE_URL}${item.route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await tab.waitForSelector("h1", { timeout: 20_000 }).catch(() => {});
  await tab.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
  await tab.evaluate(() => document.fonts?.ready).catch(() => {});
  await tab.waitForTimeout(1400); // animasi masuk selesai
  await tab.evaluate(() => window.scrollTo(0, 0));

  const base = await tab.evaluate(AUDIT_SCRIPT);
  const url = tab.url();

  await tab.screenshot({
    path: path.join(OUT_DIR, `${item.slug}-mobile.png`),
    type: "png",
  });

  await tab.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await tab.waitForTimeout(400);
  const nav = await tab.evaluate(NAV_SCRIPT);

  // Halaman sangat panjang (mis. katalog 122 produk) tidak difoto full-page:
  // melebihi batas texture Chromium dan tidak informatif untuk pratinjau.
  if (base.documentHeight <= 3000) {
    await tab.screenshot({
      path: path.join(OUT_DIR, `${item.slug}-mobile-full.png`),
      type: "png",
      fullPage: true,
    });
  }

  await context.close();
  return { ...item, url, ...base, ...nav };
}

/* --------------------------------------------------------------------- *
 * Contact sheet: semua halaman mobile dalam satu gambar
 * --------------------------------------------------------------------- */
async function buildContactSheet(browser, report, { cols, file }) {
  const cell = 390;
  const gap = 26;
  const pad = 56;
  const headerH = 150;
  const captionH = 62;
  const rows = Math.ceil(report.length / cols);
  const width = cols * cell + (cols + 1) * gap;
  const height = headerH + rows * (captionH + 844) + (rows + 1) * gap + pad;

  const cells = report
    .map((r) => {
      const src = pathToFileURL(path.join(OUT_DIR, `${r.slug}-mobile.png`)).href;
      return `
        <figure>
          <figcaption>
            <span class="label">${r.label}</span>
            <span class="route">${r.route.replace("?preview=1", "")}</span>
          </figcaption>
          <div class="phone"><img src="${src}" alt="${r.label}" /></div>
        </figure>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8" /><style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { background: #070D0A; }
  body {
    width: ${width}px; height: ${height}px; overflow: hidden;
    font-family: "Segoe UI", system-ui, sans-serif; color: #E9EDE9;
    padding: ${pad}px;
    background-image:
      radial-gradient(ellipse 70% 42% at 50% -4%, rgba(46,139,87,.22) 0%, rgba(7,13,10,0) 70%),
      radial-gradient(ellipse 60% 36% at 4% 104%, rgba(20,56,40,.20) 0%, rgba(7,13,10,0) 72%);
  }
  header { height: ${headerH - pad}px; }
  h1 { font-size: 32px; font-weight: 700; letter-spacing: .02em; }
  .sub { margin-top: 10px; font-size: 13px; letter-spacing: .26em; text-transform: uppercase; color: #8FC7AA; }
  .rule { margin-top: 20px; height: 1px; width: 260px;
    background: linear-gradient(90deg, rgba(46,139,87,.9), rgba(46,139,87,0)); }
  .grid { display: grid; grid-template-columns: repeat(${cols}, ${cell}px); gap: ${gap}px; }
  figure { display: flex; flex-direction: column; }
  figcaption { height: ${captionH}px; display: flex; flex-direction: column; justify-content: flex-end; padding-bottom: 8px; }
  .label { font-size: 14px; font-weight: 700; letter-spacing: .03em; color: #F3F7F4; }
  .route { font-size: 11px; color: rgba(166,188,175,.75); margin-top: 3px; }
  .phone { border-radius: 26px; overflow: hidden; border: 1px solid rgba(46,139,87,.28);
    box-shadow: 0 34px 70px -34px rgba(0,0,0,.95), 0 0 0 1px rgba(0,0,0,.5); background: #0B1410; }
  .phone img { display: block; width: ${cell}px; height: auto; }
</style></head>
<body>
  <header>
    <h1>RUCOLA FOOD SUPLIER — Pratinjau Mobile</h1>
    <p class="sub">390 × 844 px · ${report.length} halaman · tanpa terpotong</p>
    <div class="rule"></div>
  </header>
  <div class="grid">${cells}</div>
</body></html>`;

  const htmlPath = path.join(OUT_DIR, `_${file}.html`);
  await fs.writeFile(htmlPath, html, "utf8");

  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  await page.evaluate(async () => {
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? Promise.resolve() : new Promise((res) => (img.onload = img.onerror = res))
      )
    );
  });
  await page.waitForTimeout(250);
  const out = path.join(OUT_DIR, `${file}.png`);
  await page.screenshot({ path: out, type: "png" });
  await page.close();
  await fs.rm(htmlPath, { force: true });
  return out;
}

function summarize(report) {
  const lines = [];
  for (const r of report) {
    const problems = [];
    if (r.documentOverflowX > 0) problems.push(`overflow-x ${r.documentOverflowX}px`);
    if (r.offenderCount) problems.push(`${r.offenderCount} elemen keluar layar`);
    if (r.truncatedCount) problems.push(`${r.truncatedCount} teks terpotong (…)`);
    if (r.clippedCount) problems.push(`${r.clippedCount} kotak memotong konten`);
    if (r.coveredCount) problems.push(`${r.coveredCount} konten di bawah bottom-nav`);
    lines.push(`${problems.length ? "GAGAL" : "OK   "}  ${r.slug.padEnd(10)} ${r.label}${problems.length ? " — " + problems.join(", ") : ""}`);
  }
  return lines.join("\n");
}

async function main() {
  if (!(await isUp())) {
    console.error(`Server ${BASE_URL} tidak aktif. Jalankan \`npm run start\` dulu.`);
    process.exitCode = 1;
    return;
  }

  await fs.mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });

  try {
    const states = {
      admin: await loginState(browser, "admin"),
      pelanggan: await loginState(browser, "pelanggan"),
    };
    const page = await browser.newPage();

    const report = [];
    for (const item of PAGES) {
      const res = await auditPage(browser, item, states[item.role] ?? undefined);
      report.push(res);
      console.log(`${res.slug.padEnd(10)} ${res.label}`);
    }

    await page.close();
    await fs.writeFile(path.join(OUT_DIR, "mobile-audit.json"), JSON.stringify(report, null, 2));

    console.log("\n=== HASIL AUDIT (390 x 844) ===\n");
    console.log(summarize(report));
    for (const r of report) {
      if (!r.offenderCount && !r.truncatedCount && !r.clippedCount && !r.coveredCount && !r.documentOverflowX) continue;
      console.log(`\n--- ${r.slug} (${r.url}) ---`);
      for (const o of r.offenders) console.log(`  keluar layar  <${o.tag}> left=${o.left} right=${o.right} "${o.text}" | ${o.cls}`);
      for (const t of r.truncated) console.log(`  teks terpotong "${t.text}" perlu ${t.need}px, tersedia ${t.have}px | ${t.cls}`);
      for (const c of r.clipped) console.log(`  kotak memotong "${c.text}" perlu ${c.need}px, tersedia ${c.have}px | ${c.cls}`);
      for (const c of r.covered) console.log(`  tertutup nav  <${c.tag}> "${c.text}" bottom=${c.bottom} navTop=${c.navTop}`);
    }
    console.log(`\nScreenshot: ${OUT_DIR}`);
    const overview = await buildContactSheet(browser, report, { cols: 3, file: "mobile-all-pages" });
    const detail = await buildContactSheet(browser, report, { cols: 2, file: "mobile-all-pages-detail" });
    console.log(`Rangkuman 4 kolom : ${overview}`);
    console.log(`Rangkuman 2 kolom : ${detail}`);
  } finally {
    await browser.close().catch(() => {});
    await sleep(50);
  }
}

main().catch((error) => {
  console.error("GAGAL:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
