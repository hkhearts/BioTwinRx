import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'dist');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

fs.copyFileSync(path.join(root, 'portal', 'index.html'), path.join(outDir, 'index.html'));
fs.cpSync(path.join(root, 'site-1-wearable'), path.join(outDir, 'site-1-wearable'), { recursive: true });
fs.cpSync(path.join(root, 'site-3-vr-room'), path.join(outDir, 'site-3-vr-room'), { recursive: true });

console.log('Built BioTwinRx static distribution in dist/');
