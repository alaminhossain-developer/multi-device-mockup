import { NextResponse } from "next/server";
import sharp from "sharp";

export const runtime = "nodejs";
export const maxDuration = 60;

function isSafeUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (!["http:", "https:"].includes(u.protocol)) return false;

    const host = u.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1") return false;
    if (host.endsWith(".local")) return false;

    return true;
  } catch {
    return false;
  }
}

async function launchBrowser() {
  // ✅ On Vercel: use serverless Chromium
  if (process.env.VERCEL) {
    const chromium = (await import("@sparticuz/chromium")).default;
    const puppeteerCore = await import("puppeteer-core");

    return puppeteerCore.default.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });
  }

  // ✅ Local (Windows/Mac/Linux): use normal Puppeteer bundled Chromium
  const puppeteer = await import("puppeteer");

return puppeteer.default.launch({
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"]
});
}

async function takeScreenshot(url: string, width: number, height: number) {
  const browser = await launchBrowser();

  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height });

    await page.goto(url, { waitUntil: "networkidle2", timeout: 45_000 });
    await page.waitForTimeout(800);

    const buf = await page.screenshot({ type: "png" });
    return Buffer.from(buf as Buffer);
  } finally {
    await browser.close();
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const url = body?.url;

    if (!url || typeof url !== "string" || !isSafeUrl(url)) {
      return NextResponse.json({ error: "Invalid/unsafe URL" }, { status: 400 });
    }

    // 3 device sizes
    const [desktop, tablet, mobile] = await Promise.all([
      takeScreenshot(url, 1440, 900),
      takeScreenshot(url, 834, 1112),
      takeScreenshot(url, 390, 844),
    ]);

    // Resize for clean layout
    const d = sharp(desktop).resize({ width: 900 });
    const t = sharp(tablet).resize({ width: 480 });
    const m = sharp(mobile).resize({ width: 320 });

    const [dMeta, tMeta, mMeta] = await Promise.all([
      d.metadata(),
      t.metadata(),
      m.metadata(),
    ]);

    const pad = 40;
    const outW =
      pad +
      (dMeta.width || 0) +
      pad +
      (tMeta.width || 0) +
      pad +
      (mMeta.width || 0) +
      pad;

    const outH =
      pad +
      Math.max(dMeta.height || 0, tMeta.height || 0, mMeta.height || 0) +
      pad;

    const finalImage = await sharp({
      create: {
        width: outW,
        height: outH,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .composite([
        { input: await d.png().toBuffer(), left: pad, top: pad },
        { input: await t.png().toBuffer(), left: pad + (dMeta.width || 0) + pad, top: pad },
        {
          input: await m.png().toBuffer(),
          left: pad + (dMeta.width || 0) + pad + (tMeta.width || 0) + pad,
          top: pad,
        },
      ])
      .png()
      .toBuffer();

    return NextResponse.json({ imageBase64: finalImage.toString("base64") });
  } catch (err: any) {
    console.error("API ERROR:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to generate" },
      { status: 500 }
    );
  }
}