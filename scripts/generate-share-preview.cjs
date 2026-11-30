const path = require("node:path");
const sharp = require("sharp");

async function main() {
  // Use the exact first slideshow image selected on the homepage on 30 November 2026.
  // Keep the entire photograph visible, without adding branding or text.
  const source = path.join(__dirname, "..", "public", "products", "uploads", "image-1-1.jpg");
  const target = path.join(__dirname, "..", "public", "branding", "share-preview-calendar-v1.png");
  await sharp(source).rotate()
    .resize(1200, 630, { fit: "contain", background: "#ffffff" })
    .flatten({ background: "#ffffff" })
    .png().toFile(target);
}
main().catch(error => { console.error(error); process.exitCode = 1; });
