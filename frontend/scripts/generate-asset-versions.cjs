// Build-time content fingerprints. No timestamps, image copies or external dependencies.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..', 'public');
const output = path.resolve(__dirname, '..', 'utils', 'publicAssetVersions.json');
const extensions = /\.(?:avif|gif|ico|jpe?g|jfif|png|svg|webp|woff2?|ttf|otf)$/i;
function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return walk(file);
    return entry.isFile() && extensions.test(entry.name) ? [file] : [];
  });
}
function createManifest() {
  const entries = walk(root).map(file => {
    const key = '/' + path.relative(root, file).split(path.sep).join('/');
    const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 16);
    return [key, hash];
  }).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return Object.fromEntries(entries);
}
function generate() {
  const manifest = createManifest();
  const contents = JSON.stringify(manifest, null, 2) + '\n';
  if (!fs.existsSync(output) || fs.readFileSync(output, 'utf8') !== contents) {
    fs.writeFileSync(output, contents, 'utf8');
  }
  console.log(`Asset versions: ${Object.keys(manifest).length} content fingerprints.`);
}
if (require.main === module) generate();
module.exports = { createManifest, generate };
