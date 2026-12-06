import fs from 'node:fs';
import path from 'node:path';

const binName = process.platform === 'win32' ? 'xahau-vault-sidecar.exe' : 'xahau-vault-sidecar';
const staleName = process.platform === 'win32' ? 'xahau-vault-sidecar' : 'xahau-vault-sidecar.exe';
const srcPath = path.resolve('rust-vault', 'target', 'release', binName);
const destDir = path.resolve('build', 'bin');
const destPath = path.join(destDir, binName);
const stalePath = path.join(destDir, staleName);

fs.mkdirSync(destDir, { recursive: true });

// Purge stale cross-OS binaries so installers only bundle the active platform's sidecar
if (fs.existsSync(stalePath)) {
  fs.rmSync(stalePath, { force: true });
  console.log(`[stage-sidecar] Purged stale cross-OS binary build/bin/${staleName}`);
}

if (fs.existsSync(srcPath)) {
  fs.copyFileSync(srcPath, destPath);
  if (process.platform !== 'win32') {
    fs.chmodSync(destPath, 0o755);
  }
  const sizeKb = (fs.statSync(destPath).size / 1024).toFixed(1);
  console.log(`[stage-sidecar] Staged ${binName} (${sizeKb} KB) -> build/bin/${binName}`);
} else {
  console.log(`[stage-sidecar] Rust release binary not found at ${srcPath} (run "npm run build:rust" to bundle native Rust vault)`);
}
