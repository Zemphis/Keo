import { useEffect, useRef, useState } from 'react';
import { CppRunner } from '../runner/cpp/cppRunner';
import type { RunResult, ToolchainProgress } from '../runner/types';

const SAMPLES: Record<string, { source: string; stdin: string }> = {
  'STL demo': {
    source: `using namespace std;

int main() {
  int n; cin >> n;
  vector<int> v(n);
  for (auto &x : v) cin >> x;
  unordered_map<int, int> freq;
  for (int x : v) freq[x]++;
  sort(v.begin(), v.end());
  cout << "sorted:";
  for (int x : v) cout << ' ' << x;
  cout << endl << "distinct: " << freq.size() << endl;
}`,
    stdin: '6\n5 3 5 1 9 3\n',
  },
  'Infinite loop (timeout)': {
    source: `using namespace std;

int main() {\n  volatile long long i = 0;\n  while (true) i++;\n}`,
    stdin: '',
  },
  'Compile error': {
    source: `using namespace std;

int main() {\n  vector<int> v = {1, 2, 3}\n  cout << v.size() << endl;\n}`,
    stdin: '',
  },
  'Runtime error': {
    source: `using namespace std;

int main() {\n  vector<int> v;\n  v.at(5) = 1; // no exceptions: aborts\n}`,
    stdin: '',
  },
  'Output flood': {
    source: `using namespace std;

int main() {\n  while (true) cout << "spam spam spam spam\\n";\n}`,
    stdin: '',
  },
};

const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toFixed(2)} s` : `${ms.toFixed(0)} ms`);

export function CppSpike() {
  const runner = useRef<CppRunner | null>(null);
  const [source, setSource] = useState(SAMPLES['STL demo'].source);
  const [stdin, setStdin] = useState(SAMPLES['STL demo'].stdin);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<ToolchainProgress | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    runner.current = new CppRunner();
    return () => runner.current?.dispose();
  }, []);

  async function run() {
    if (!runner.current) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await runner.current.run({ source, stdin, timeoutMs: 3000 }, setProgress);
      setResult(r);
      const t = r.timings;
      setHistory((h) =>
        [`${r.status}: load ${fmt(t.loadMs)}, compile ${fmt(t.compileMs)}, run ${fmt(t.runMs)}`, ...h].slice(0, 8),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <section>
      <h2>C++ in the browser</h2>
      <p className="muted">
        Compiles with clang (WebAssembly) in a worker using a precompiled STL header, then runs the program in a
        separate worker that is killed after 3 s. Common STL headers (vector, unordered_map, algorithm, iostream, …) are
        available without <code>#include</code>.
      </p>
      <div className="row">
        {Object.keys(SAMPLES).map((name) => (
          <button
            key={name}
            onClick={() => {
              setSource(SAMPLES[name].source);
              setStdin(SAMPLES[name].stdin);
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="grid-2">
        <label>
          <span className="muted">main.cpp</span>
          <textarea rows={14} value={source} onChange={(e) => setSource(e.target.value)} spellCheck={false} />
        </label>
        <label>
          <span className="muted">stdin</span>
          <textarea rows={14} value={stdin} onChange={(e) => setStdin(e.target.value)} spellCheck={false} />
        </label>
      </div>
      <div className="row">
        <button className="primary" onClick={run} disabled={busy}>
          {busy ? 'Running…' : 'Compile & run'}
        </button>
        {progress && progress.doneBytes < progress.totalBytes && (
          <span className="muted">
            Downloading toolchain: {((100 * progress.doneBytes) / progress.totalBytes).toFixed(0)}% of{' '}
            {(progress.totalBytes / 1e6).toFixed(0)} MB
          </span>
        )}
      </div>
      {error && <pre className="bad">{error}</pre>}
      {result && (
        <div data-testid="cpp-result" data-status={result.status}>
          <div className={result.status === 'ok' ? 'ok' : 'bad'}>
            Status: <strong>{result.status}</strong>
            {result.exitCode !== null && ` (exit ${result.exitCode})`}
          </div>
          {result.diagnostics && <pre>{result.diagnostics}</pre>}
          {result.stdout && <pre data-testid="cpp-stdout">{result.stdout}</pre>}
          {result.stderr && <pre className="bad">{result.stderr}</pre>}
        </div>
      )}
      {history.length > 0 && (
        <>
          <h2 style={{ marginTop: 16 }}>Timings</h2>
          <pre data-testid="cpp-timings">{history.join('\n')}</pre>
        </>
      )}
    </section>
  );
}
