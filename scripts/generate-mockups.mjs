#!/usr/bin/env node
/**
 * generate-mockups.mjs
 * ---------------------------------------------------------------------------
 * Menghasilkan gambar mockup presentasi beresolusi tinggi (Retina 2x PNG)
 * untuk aplikasi RUCOLA FOOD SUPLIER.
 *
 *  1. Menjalankan server `localhost:3000` bila belum aktif.
 *  2. Auto-capture halaman aplikasi (login, dashboard, katalog, order,
 *     transaksi) pada 1440x900 @2x + 390x844 @2x untuk versi mobile.
 *  3. Membungkus screenshot ke bingkai MacBook Pro & iPhone modern di atas
 *     latar presentasi dark emerald luxury, lalu mengekspor 3 file PNG ke
 *     folder ./mockups/.
 *
 * Pemakaian:  node scripts/generate-mockups.mjs [--keep]
 * ---------------------------------------------------------------------------
 */

import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "mockups");
const SHOT_DIR = path.join(OUT_DIR, ".shots");
const RENDER_DIR = path.join(OUT_DIR, ".render");

const BASE_URL = process.env.MOCKUP_BASE_URL ?? "http://localhost:3000";
const ADMIN = { email: "admin@rucola.com", password: "rucola2026" };

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const SCALE = 2; // Retina
const STAGE = { width: 1680, height: 1050 };

const KEEP_TEMP = process.argv.includes("--keep");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const log = (...args) => console.log(...args);

/* --------------------------------------------------------------------- *
 * 1. Server lokal
 * --------------------------------------------------------------------- */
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

async function ensureServer() {
  if (await isUp()) {
    log("• Server localhost:3000 sudah aktif.");
    return null;
  }

  log("• Server belum aktif — menjalankan `npm run start` di background...");
  const child = spawn("npm", ["run", "start"], {
    cwd: ROOT,
    shell: true,
    stdio: "ignore",
    windowsHide: true,
  });

  for (let attempt = 1; attempt <= 60; attempt += 1) {
    await sleep(1000);
    if (await isUp()) {
      log(`• Server siap setelah ${attempt}s.`);
      return child;
    }
  }

  throw new Error("Server localhost:3000 tidak merespons dalam 60 detik.");
}

/* --------------------------------------------------------------------- *
 * 2. Capture halaman aplikasi
 * --------------------------------------------------------------------- */
async function capture(page, name) {
  const file = path.join(SHOT_DIR, `${name}.png`);
  await page.screenshot({ path: file, type: "png" });
  const { size } = await fs.stat(file);
  const kb = Math.round(size / 1024);
  if (kb < 15) log(`  ! ${name}.png hanya ${kb} KB — kemungkinan halaman kosong.`);
  else log(`  • ${name}.png  ${kb} KB`);
  return file;
}

async function openPage(page, route, waitFor) {
  await page.goto(`${BASE_URL}${route}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });

  await page.waitForSelector("h1", { timeout: 30_000 }).catch(() => {});
  if (waitFor) await page.waitForSelector(waitFor, { timeout: 30_000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  await page.waitForTimeout(1200); // biarkan animasi masuk selesai
}

async function captureDesktop(browser) {
  log("• Capture versi desktop (1440×900 @2x):");
  const context = await browser.newContext({
    viewport: DESKTOP,
    deviceScaleFactor: SCALE,
    colorScheme: "dark",
    locale: "id-ID",
    timezoneId: "Asia/Makassar",
  });
  const page = await context.newPage();

  // a. Halaman login (pakai ?preview=1 agar tidak dialihkan ke dashboard)
  await openPage(page, "/login?preview=1", "h1");
  await capture(page, "login-desktop");

  // b. Login otomatis lewat API agar cookie sesi tersimpan di context
  const res = await context.request.post(`${BASE_URL}/api/auth/login`, {
    data: ADMIN,
  });
  if (!res.ok()) {
    throw new Error(`Login otomatis gagal (HTTP ${res.status()}).`);
  }
  const session = await res.json();
  log(`  • Login otomatis sebagai ${session.user?.name ?? ADMIN.email} (${session.user?.role ?? "?"})`);

  // c. Halaman utama aplikasi
  const routes = [
    ["dashboard-desktop", "/dashboard", null],
    ["katalog-desktop", "/katalog", null],
    ["order-desktop", "/order", null],
    ["transaksi-desktop", "/transaksi", "table tbody tr"],
  ];

  for (const [name, route, waitFor] of routes) {
    await openPage(page, route, waitFor);
    await capture(page, name);
  }

  const storageState = await context.storageState();
  await context.close();
  return storageState;
}

async function captureMobile(browser, storageState) {
  log("• Capture versi mobile (390×844 @2x):");
  const context = await browser.newContext({
    viewport: MOBILE,
    deviceScaleFactor: SCALE,
    colorScheme: "dark",
    locale: "id-ID",
    isMobile: true,
    hasTouch: true,
    storageState,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  });
  const page = await context.newPage();

  for (const [name, route] of [
    ["dashboard-mobile", "/dashboard"],
    ["order-mobile", "/order"],
  ]) {
    await openPage(page, route, null);
    await capture(page, name);
  }

  await context.close();
}

/* --------------------------------------------------------------------- *
 * 3. Komposisi mockup
 * --------------------------------------------------------------------- */
const SHOTS = {
  login: "../.shots/login-desktop.png",
  dashboard: "../.shots/dashboard-desktop.png",
  katalog: "../.shots/katalog-desktop.png",
  order: "../.shots/order-desktop.png",
  transaksi: "../.shots/transaksi-desktop.png",
  dashboardMobile: "../.shots/dashboard-mobile.png",
  orderMobile: "../.shots/order-mobile.png",
};

const LOCK_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="rgba(214,231,222,.6)" stroke-width="2.2" stroke-linecap="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.2a4 4 0 0 1 8 0v3.3"/></svg>`;

const SHARED_CSS = `
@import url("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Playfair+Display:wght@500;600;700&display=swap");

* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { overflow: hidden; }
body {
  background: #070D0A;
  color: #F3F7F4;
  font-family: "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.stage { position: relative; overflow: hidden; background: #070D0A; }

/* Glow memakai radial-gradient yang sudah lembut — tanpa filter blur agar
   rasterisasi ribuan piksel tetap cepat & stabil saat screenshot. */
.glow { position: absolute; border-radius: 50%; }
.g1 { width: 1480px; height: 1480px; left: 50%; top: -760px; transform: translateX(-50%);
      background: radial-gradient(circle, rgba(46,139,87,.26) 0%, rgba(20,56,40,.12) 45%, rgba(7,13,10,0) 72%); }
.g2 { width: 1240px; height: 1240px; left: -440px; bottom: -680px;
      background: radial-gradient(circle, rgba(20,56,40,.46) 0%, rgba(7,13,10,0) 70%); }
.g3 { width: 1040px; height: 1040px; right: -400px; top: 240px;
      background: radial-gradient(circle, rgba(29,78,56,.34) 0%, rgba(7,13,10,0) 72%); }
.vignette { position: absolute; inset: 0;
      background: radial-gradient(ellipse at 50% 8%, rgba(7,13,10,0) 32%, rgba(7,13,10,.86) 100%); }

.chip { display: inline-flex; align-items: center; gap: 11px; border: 1px solid rgba(46,139,87,.32);
  background: rgba(11,20,16,.72); border-radius: 999px; padding: 9px 21px; font-size: 12px;
  font-weight: 700; letter-spacing: .3em; text-transform: uppercase; color: #8FC7AA; }
.chip i { display: block; width: 6px; height: 6px; border-radius: 50%; background: #2E8B57;
  box-shadow: 0 0 14px rgba(46,139,87,.95); }

h1 { font-family: "Playfair Display", Georgia, "Times New Roman", serif; font-weight: 600; letter-spacing: .012em; color: #F3F7F4; }
.rule { height: 1px; background: linear-gradient(90deg, rgba(46,139,87,0) 0%, rgba(46,139,87,.85) 50%, rgba(46,139,87,0) 100%); }
.sub { color: #A6BCAF; }
ul.points { list-style: none; }
ul.points li { display: flex; align-items: flex-start; gap: 12px; }
ul.points li::before { content: ""; flex: none; width: 6px; height: 6px; margin-top: 9px; border-radius: 50%;
  background: #2E8B57; box-shadow: 0 0 12px rgba(46,139,87,.85); }

.labels { position: absolute; z-index: 8; font-size: 12px; letter-spacing: .2em; text-transform: uppercase;
  color: rgba(169,189,177,.62); white-space: nowrap; }

/* ---- MacBook Pro frame ---- */
.laptop { position: absolute; z-index: 3; }
.laptop .body { border-radius: 30px; padding: 16px; border: 1px solid rgba(255,255,255,.10);
  background: linear-gradient(180deg, #2A3B33 0%, #121E19 52%, #0A120E 100%);
  box-shadow: 0 90px 170px -60px rgba(0,0,0,.95), 0 0 0 1px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.08); }
.chrome { display: flex; align-items: center; gap: 12px; padding: 2px 10px 14px; }
.dots { display: flex; gap: 8px; }
.dots i { display: block; width: 12px; height: 12px; border-radius: 50%; }
.url { display: flex; flex: 1; max-width: 460px; height: 30px; margin: 0 auto; padding: 0 16px;
  align-items: center; justify-content: center; gap: 8px; border-radius: 999px;
  background: rgba(0,0,0,.5); border: 1px solid rgba(255,255,255,.07);
  color: rgba(214,231,222,.62); font-size: 12.5px; letter-spacing: .01em; }
.screen { position: relative; border-radius: 18px; overflow: hidden; background: #0B1410;
  box-shadow: inset 0 0 0 1px rgba(0,0,0,.75); }
.screen img { display: block; width: 100%; height: auto; }
.gloss { position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(126deg, rgba(255,255,255,.075) 0%, rgba(255,255,255,0) 24%,
              rgba(255,255,255,0) 68%, rgba(255,255,255,.05) 100%); }
.base { width: 70%; height: 15px; margin: 0 auto; border-radius: 0 0 18px 18px;
  background: linear-gradient(180deg, #1E2D27, #0A120E); }
.base-shadow { width: 46%; height: 9px; margin: 0 auto; border-radius: 999px;
  background: rgba(0,0,0,.62); filter: blur(7px); }

/* ---- iPhone frame ---- */
.phone { position: absolute; z-index: 6; }
.phone .body { position: relative; border-radius: 62px; padding: 13px; border: 1px solid rgba(255,255,255,.13);
  background: linear-gradient(180deg, #3C4F46 0%, #17231E 58%, #0A120E 100%);
  box-shadow: 0 70px 130px -45px rgba(0,0,0,.95), 0 0 0 1px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.1); }
.phone .screen { border-radius: 50px; }
.phone .island { position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
  width: 112px; height: 32px; border-radius: 999px; background: #000; z-index: 3;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.06); }
.btn { position: absolute; width: 4px; border-radius: 999px; background: rgba(255,255,255,.16); }
.b1 { left: -4px; top: 150px; height: 44px; }
.b2 { left: -4px; top: 212px; height: 74px; }
.b3 { right: -4px; top: 178px; height: 96px; }
`;

const laptop = ({ src, url, width, style, radius = 18 }) => `
  <div class="laptop" style="width:${width}px;${style}">
    <div class="body">
      <div class="chrome">
        <div class="dots">
          <i style="background:#F45B52"></i><i style="background:#F5BF4F"></i><i style="background:#3FCF5A"></i>
        </div>
        <div class="url">${LOCK_SVG}<span>${url}</span></div>
        <div style="width:56px"></div>
      </div>
      <div class="screen" style="border-radius:${radius}px">
        <img src="${src}" alt="">
        <div class="gloss"></div>
      </div>
    </div>
    <div class="base"></div>
    <div class="base-shadow"></div>
  </div>`;

const phone = ({ src, width, style }) => `
  <div class="phone" style="width:${width}px;${style}">
    <div class="body">
      <span class="btn b1"></span><span class="btn b2"></span><span class="btn b3"></span>
      <div class="screen">
        <img src="${src}" alt="">
        <div class="island"></div>
        <div class="gloss"></div>
      </div>
    </div>
  </div>`;

const label = (text, style) => `<div class="labels" style="${style}">${text}</div>`;

const shell = (body) => `<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8"><title>RUCOLA mockup</title><style>${SHARED_CSS}</style></head>
<body style="width:${STAGE.width}px;height:${STAGE.height}px">
  <div class="stage" style="width:${STAGE.width}px;height:${STAGE.height}px">
    <div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div>
    <div class="vignette"></div>
    ${body}
  </div>
</body>
</html>`;

/* --- Scene 1: hero multi-device (Dashboard laptop + Order mobile) --- */
function sceneHero() {
  const w = 1026;
  const left = 271;
  const top = 300;
  const phoneW = 262;

  return shell(`
    <div style="position:relative;z-index:5;text-align:center;padding-top:70px">
      <span class="chip"><i></i>Showcase 2026</span>
      <h1 style="font-size:74px;line-height:1.05;margin-top:28px">RUCOLA FOOD SUPLIER</h1>
      <div class="rule" style="width:240px;margin:26px auto 0"></div>
      <p class="sub" style="font-size:21px;margin-top:22px">
        Sistem Manajemen Order &amp; Keuangan B2B — Dashboard Desktop &amp; Order Mobile
      </p>
    </div>

    ${laptop({ src: SHOTS.dashboard, url: "rucola-foods.id/dashboard", width: w, style: `left:${left}px;top:${top}px` })}
    ${phone({ src: SHOTS.orderMobile, width: phoneW, style: `left:${left + w - 152}px;top:500px` })}

    ${label("Dashboard Keuangan · 1440 × 900", `left:${left + 6}px;top:${top - 36}px`)}
    ${label("Order Mobile · 390 × 844", `left:${left + w - 152}px;top:462px`)}
  `);
}

/* --- Scene 2: login showcase --- */
function sceneLogin() {
  const w = 1010;
  const left = 640;
  const top = 176;

  return shell(`
    <div style="position:absolute;left:110px;top:250px;width:472px;z-index:5">
      <span class="chip"><i></i>Akses Aman</span>
      <h1 style="font-size:56px;line-height:1.08;margin-top:26px">Halaman Login</h1>
      <div class="rule" style="width:168px;margin:24px 0 0"></div>
      <p class="sub" style="font-size:18px;line-height:1.65;margin-top:20px">
        Autentikasi berbasis sesi dengan peran
        <strong style="color:#DCEDE2;font-weight:700">Admin</strong> dan
        <strong style="color:#DCEDE2;font-weight:700">Staff</strong>,
        ditutup animasi sambutan sinematik khas RUCOLA.
      </p>
      <ul class="points" style="margin-top:30px;display:flex;flex-direction:column;gap:15px;
          font-size:16px;line-height:1.5;color:#AFC2B7">
        <li>Animasi sambutan &amp; transisi masuk yang halus</li>
        <li>Tombol demo cepat Admin / Staff</li>
        <li>Tema dark emerald luxury, satu layar penuh</li>
      </ul>
    </div>

    ${laptop({ src: SHOTS.login, url: "rucola-foods.id/login", width: w, style: `left:${left}px;top:${top}px` })}
    ${label("Halaman Login · 1440 × 900", `left:${left + 6}px;top:${top - 36}px`)}
  `);
}

/* --- Scene 3: katalog & riwayat transaksi --- */
function sceneKatalogTransaksi() {
  const kat = { w: 760, left: 130, top: 300 };
  const trx = { w: 800, left: 780, top: 340 };
  const ph = { w: 200, left: 96, top: 640 };

  return shell(`
    <div style="position:relative;z-index:5;text-align:center;padding-top:64px">
      <span class="chip"><i></i>Modul Operasional</span>
      <h1 style="font-size:62px;line-height:1.06;margin-top:26px">Katalog &amp; Riwayat Transaksi</h1>
      <div class="rule" style="width:220px;margin:24px auto 0"></div>
      <p class="sub" style="font-size:19px;margin-top:20px">
        Kelola produk, cetak nota PDF, dan pantau penjualan dalam satu alur kerja
      </p>
    </div>

    ${laptop({ src: SHOTS.katalog, url: "rucola-foods.id/katalog", width: kat.w, style: `left:${kat.left}px;top:${kat.top}px;z-index:3` })}
    ${laptop({ src: SHOTS.transaksi, url: "rucola-foods.id/transaksi", width: trx.w, style: `left:${trx.left}px;top:${trx.top}px;z-index:4` })}
    ${phone({ src: SHOTS.dashboardMobile, width: ph.w, style: `left:${ph.left}px;top:${ph.top}px` })}

    ${label("Katalog Produk", `left:${kat.left + 6}px;top:${kat.top - 36}px`)}
    ${label("Riwayat Transaksi", `left:${trx.left + 6}px;top:${trx.top - 36}px`)}
  `);
}

async function renderScene(browser, { file, html }) {
  const htmlPath = path.join(RENDER_DIR, `${file}.html`);
  await fs.writeFile(htmlPath, html, "utf8");

  const page = await browser.newPage({
    viewport: { width: STAGE.width, height: STAGE.height },
    deviceScaleFactor: SCALE,
  });

  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  await page
    .evaluate(async () => {
      try {
        await document.fonts.ready;
      } catch {
        /* abaikan */
      }
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
              })
        )
      );
    })
    .catch(() => {});

  await page.waitForTimeout(700);

  const out = path.join(OUT_DIR, `${file}.png`);
  await page.screenshot({ path: out, type: "png", timeout: 120_000 });
  await page.close();
  return out;
}

/* --------------------------------------------------------------------- *
 * Main
 * --------------------------------------------------------------------- */
async function main() {
  const started = Date.now();
  log("\n=== RUCOLA MOCKUP GENERATOR ===\n");

  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.rm(SHOT_DIR, { recursive: true, force: true });
  await fs.rm(RENDER_DIR, { recursive: true, force: true });
  await fs.mkdir(SHOT_DIR, { recursive: true });
  await fs.mkdir(RENDER_DIR, { recursive: true });

  const server = await ensureServer();
  let browser;

  try {
    browser = await chromium.launch({ headless: true });

    const storageState = await captureDesktop(browser);
    await captureMobile(browser, storageState);

    log("\n• Menyusun komposisi mockup (1680×1050 @2x = 3360×2100 px):");
    const scenes = [
      ["1-mockup-hero-multi-device", sceneHero()],
      ["2-mockup-login-showcase", sceneLogin()],
      ["3-mockup-katalog-transaksi", sceneKatalogTransaksi()],
    ];

    const results = [];
    for (const [file, html] of scenes) {
      const out = await renderScene(browser, { file, html });
      const { size } = await fs.stat(out);
      results.push({ out, size });
      log(`  • ${file}.png  ${Math.round(size / 1024)} KB`);
    }

    if (!KEEP_TEMP) {
      await fs.rm(SHOT_DIR, { recursive: true, force: true });
      await fs.rm(RENDER_DIR, { recursive: true, force: true });
      log("\n• Cleanup: folder sementara (.shots, .render) dihapus.");
    }

    log("\n=== SELESAI ===");
    log(`Total waktu: ${((Date.now() - started) / 1000).toFixed(1)}s\n`);
    log("File mockup siap pakai:");
    for (const { out } of results) log(`  ${out}`);
    log("");
  } finally {
    if (browser) await browser.close().catch(() => {});
    if (server) {
      try {
        if (process.platform === "win32") {
          spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
        } else {
          server.kill("SIGTERM");
        }
      } catch {
        /* abaikan */
      }
    }
  }
}

main().catch((error) => {
  console.error("\nGAGAL:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
