// Runs on `npm version <x.y.z>`: copies package.json's version into src-tauri/Cargo.toml, so the Windows file
// version of keo.exe matches the app's version (which Tauri reads from package.json).
import { readFileSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const path = 'src-tauri/Cargo.toml';
const toml = readFileSync(path, 'utf8');
const next = toml.replace(/^version = ".*"$/m, `version = "${version}"`);
if (next === toml && !toml.includes(`version = "${version}"`)) throw new Error(`no version line in ${path}`);
writeFileSync(path, next);
console.log(`sync-cargo-version: ${path} → ${version}`);
