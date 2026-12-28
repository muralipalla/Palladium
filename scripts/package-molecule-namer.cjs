// Run with Node and the extracted npm package directory as the first argument.
// A classic script also works when students open the lesson directly from disk.
const fs = require("node:fs");
const path = require("node:path");
const { gzipSync } = require("node:zlib");
const src = process.argv[2];
const dest = path.join(__dirname, "../vendor/nazuchem");
const read = file => fs.readFileSync(path.join(src, file));
const pkg = JSON.parse(read("package.json"));
if (pkg.name !== "nazuchem" || pkg.version !== "0.3.0") throw Error("Expected nazuchem 0.3.0");
fs.mkdirSync(dest, { recursive: true });
for (const file of ["LICENSE-MIT", "LICENSE-APACHE", "NOTICE", "THIRD-PARTY-NOTICES.txt"]) {
  fs.writeFileSync(path.join(dest, file), read(file));
}
const glue = read("dist/web/index.cjs").toString()
  .replace('require("node:url").pathToFileURL(__filename).href', "self.location.href");
const data = gzipSync(read("dist/nazuchem_bg.wasm"), { level: 9 }).toString("base64");
fs.writeFileSync(path.join(dest, "browser.js"), `// nazuchem ${pkg.version}, https://github.com/Ameyanagi/nazuchem
// Packaged by scripts/package-molecule-namer.cjs. See NOTICE and THIRD-PARTY-NOTICES.txt.
async function loadNazuchem() {
const module = {};
${glue}
const binary = atob("${data}");
const bytes = new Uint8Array(binary.length);
for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
await module.exports.default({module_or_path: await new Response(stream).arrayBuffer()});
return module.exports;
}
`);
