const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

async function main() {
  const dir = path.join(__dirname, "..", "public", "branding");
  const symbol = await sharp(fs.readFileSync(path.join(dir, "tetraedar-shuriken.svg")), { density: 288 })
    .resize(390, 425, { fit: "contain", background: "#ffffff00" }).png().toBuffer();
  const wordmark = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="100"><text x="600" y="68" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="500" font-size="54" letter-spacing="0.27" fill="#3f7edb">TETRAEDAR</text></svg>');
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#ffffff" } })
    .composite([{ input: symbol, left: 405, top: 100 }, { input: wordmark, left: 0, top: 435 }])
    .png().toFile(path.join(dir, "share-preview-logo-v2.png"));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
