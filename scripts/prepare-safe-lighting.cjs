// Download the exact Drei studio environment for same-origin delivery.
// Source: https://polyhaven.com/a/studio_small_03 (CC0), via pinned drei-assets.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const asset = "studio_small_03_1k.hdr";
const target = path.join(root, "public", "models", asset);
const manifest = path.join(root, "data", "safe-scene-assets.json");
const expectedBlob = "3565559df49fe13dece328c2118710f6770bc162";
const remote = "pmndrs/drei-assets/456060a26bbeb8fdf79326f224b6d99b8bcce736/hdri/" + asset;
function valid(bytes) {
  return crypto.createHash("sha1")
    .update("blob " + bytes.length + "\0")
    .update(bytes).digest("hex") === expectedBlob;
}
async function main() {
  let ready = fs.existsSync(target) && valid(fs.readFileSync(target));
  if (!ready) {
    for (const host of ["https://raw.githubusercontent.com/", "https://raw.githack.com/"]) {
      try {
        const response = await fetch(host + remote, { signal: AbortSignal.timeout(10000) });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!valid(bytes)) throw new Error("HDR checksum mismatch");
        fs.writeFileSync(target, bytes);
        ready = true;
        break;
      } catch (error) {
        console.warn("[safe lighting]", error.message);
      }
    }
  }
  fs.writeFileSync(manifest, JSON.stringify({ studioFile: ready ? "/models/" + asset : "" }, null, 2) + "\n");
  console.log(ready ? "[safe lighting] Exact studio HDR ready for local delivery." : "[safe lighting] Retaining original studio preset.");
}
main().catch((error) => {
  console.warn("[safe lighting] Retaining original studio preset:", error.message);
  fs.writeFileSync(manifest, JSON.stringify({ studioFile: "" }, null, 2) + "\n");
});
