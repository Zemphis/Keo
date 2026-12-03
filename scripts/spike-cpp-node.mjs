// Phase 0 spike: compile and run C++ with the WASM clang toolchain under Node.
// Measures cold and warm compile times. Run: node scripts/spike-cpp-node.mjs
import { runClang } from '@yowasp/clang';
import { WASI } from 'node:wasi';

const source = `#include <vector>
#include <unordered_map>
#include <algorithm>
#include <iostream>
#include <string>
using namespace std;
int main() {
  int n; cin >> n;
  vector<int> v(n);
  for (auto &x : v) cin >> x;
  unordered_map<int,int> freq;
  for (int x : v) freq[x]++;
  sort(v.begin(), v.end());
  cout << "sorted:";
  for (int x : v) cout << ' ' << x;
  cout << endl << "distinct: " << freq.size() << endl;
}`;

async function compile() {
  const t0 = performance.now();
  const out = await runClang(['clang++', '-O1', '-fno-exceptions', 'main.cpp', '-o', 'main.wasm'], {
    'main.cpp': source,
  });
  return { wasm: out['main.wasm'], ms: performance.now() - t0 };
}

const cold = await compile();
console.log(`cold compile: ${cold.ms.toFixed(0)} ms, output ${cold.wasm.length} bytes`);
const warm = await compile();
console.log(`warm compile: ${warm.ms.toFixed(0)} ms`);

// Run with stdin piped through a temp file (node:wasi needs real fds).
import { writeFileSync, openSync, closeSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'keo-'));
writeFileSync(join(dir, 'in.txt'), '6\n5 3 5 1 9 3\n');
const inFd = openSync(join(dir, 'in.txt'), 'r');
const outFd = openSync(join(dir, 'out.txt'), 'w');
const wasi = new WASI({ version: 'preview1', stdin: inFd, stdout: outFd, returnOnExit: true });
const t1 = performance.now();
const instance = await WebAssembly.instantiate(await WebAssembly.compile(warm.wasm), {
  wasi_snapshot_preview1: wasi.wasiImport,
});
const code = wasi.start(instance);
closeSync(inFd);
closeSync(outFd);
console.log(`run: ${(performance.now() - t1).toFixed(0)} ms, exit ${code}`);
console.log(readFileSync(join(dir, 'out.txt'), 'utf8'));
