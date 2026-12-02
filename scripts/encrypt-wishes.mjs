import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const privateDir = path.join(rootDir, 'private-wishes');
const exampleFile = path.join(rootDir, 'private-wishes.example', 'demo-xmas.json');
const outDir = path.join(rootDir, 'public', 'wishes');
const keysPath = path.join(privateDir, '.keys.json');
const linksPath = path.join(privateDir, 'links.txt');

const BASE_URL = 'https://trcam.github.io/advent-calendar-2026/';

const MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

function inlineLocalImage(imgPath, jsonFilePath) {
  if (!imgPath || typeof imgPath !== 'string') return undefined;
  const trimmed = imgPath.trim();
  if (!trimmed) return undefined;
  if (/^(https?:|data:)/i.test(trimmed)) return trimmed;

  const jsonDir = path.dirname(jsonFilePath);
  const candidates = [
    path.resolve(jsonDir, trimmed),
    path.resolve(privateDir, trimmed),
  ];

  for (const candidate of candidates) {
    // Prevent escaping outside rootDir
    if (!candidate.startsWith(rootDir + path.sep)) continue;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const ext = path.extname(candidate).toLowerCase();
      const mime = MIME_MAP[ext] || 'application/octet-stream';
      const b64 = fs.readFileSync(candidate).toString('base64');
      return `data:${mime};base64,${b64}`;
    }
  }

  throw new Error(`Image file not found for "${trimmed}" (referenced in ${jsonFilePath})`);
}

fs.mkdirSync(privateDir, { recursive: true });
fs.mkdirSync(outDir, { recursive: true });

let keys = {};
if (fs.existsSync(keysPath)) {
  keys = JSON.parse(fs.readFileSync(keysPath, 'utf8'));
}

const privateFiles = fs
  .readdirSync(privateDir)
  .filter((f) => f.endsWith('.json') && !f.startsWith('.'))
  .map((f) => ({ name: f.replace(/\.json$/, ''), filePath: path.join(privateDir, f) }));

const inputs = [...privateFiles];
if (!inputs.some((x) => x.name === 'demo-xmas') && fs.existsSync(exampleFile)) {
  inputs.push({ name: 'demo-xmas', filePath: exampleFile });
}

const linkLines = [];

for (const { name, filePath } of inputs) {
  const rawJson = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(rawJson);

  if (Array.isArray(parsed.days)) {
    parsed.days = parsed.days.map((day) => {
      if (day && typeof day.image === 'string' && day.image.trim()) {
        const dataUri = inlineLocalImage(day.image, filePath);
        const { image: _unused, ...rest } = day;
        return { ...rest, imageUrl: dataUri };
      }
      return day;
    });
  }

  const normalizedJson = JSON.stringify(parsed);

  if (!keys[name]) {
    const publicId = name === 'demo-xmas' ? 'demo-xmas' : crypto.randomBytes(4).toString('hex');
    const keyB64 = crypto.randomBytes(32).toString('base64url');
    keys[name] = { publicId, key: keyB64 };
  }

  const { publicId, key } = keys[name];
  const keyBuf = Buffer.from(key, 'base64url');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(normalizedJson, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const payload = Buffer.concat([encrypted, authTag]);

  const encObj = {
    iv: iv.toString('base64url'),
    data: payload.toString('base64url'),
  };

  fs.writeFileSync(path.join(outDir, `${publicId}.enc.json`), JSON.stringify(encObj, null, 2) + '\n');

  const url = `${BASE_URL}?for=${publicId}#k=${key}`;
  linkLines.push(`${name}: ${url}`);
  if (name === 'demo-xmas') {
    linkLines.push(`${name} (preview all 24 days): ${BASE_URL}?for=${publicId}&preview=1#k=${key}`);
  }
}

fs.writeFileSync(keysPath, JSON.stringify(keys, null, 2) + '\n');
fs.writeFileSync(linksPath, linkLines.join('\n') + '\n');

console.log(`Encrypted ${inputs.length} calendar(s) into public/wishes/`);
console.log(`Links saved to private-wishes/links.txt`);
for (const line of linkLines) {
  console.log(' ->', line);
}
