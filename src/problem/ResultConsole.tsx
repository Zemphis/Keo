import { createContext, useContext, useState } from 'react';
import { Whiskers } from '../components/Cat/Cat';
import { Link } from 'react-router';
import { buttonClass } from '../components/Button/buttonClass';
import { Button } from '../components/Button/Button';
import { Icon } from '../components/Icon/Icon';
import type { Language } from '../content/language';
import type { BuiltProblem } from '../content/schema';
import type { Diagnostic } from '../runner/diagnostics';
import type { ProblemOutcome, ProblemReport, RunMode, TestReport, TestVerdict } from '../runner/problemRun';
import { formatArgs, formatMs, signatureIn, valueIn } from './format';
import { formatMb, loadToolchain, RUNTIME_NAME, useToolchain } from './toolchain';

/** The workspace's language, for the console's parts. */
const LanguageContext = createContext<Language>('cpp');
const useLang = () => useContext(LanguageContext);
import styles from './Workspace.module.css';

export type ConsoleTab = 'tests' | 'result';

/** What the last accepted Submit or give-up earned. */
export interface Reward {
  xp: number;
  firstSolve: boolean;
  /** "3d": when the problem comes back for review, if this changed its schedule. */
  nextReview: string | null;
  /** The attempt was a re-solve from the review queue. */
  fromReview: boolean;
}

const OUTCOME_LABEL: Record<ProblemOutcome, string> = {
  accepted: 'Accepted',
  wrong_answer: 'Wrong answer',
  compile_error: 'Compile error',
  runtime_error: 'Runtime error',
  timeout: 'Time limit exceeded',
  output_limit: 'Output limit exceeded',
};

const VERDICT_LABEL: Record<TestVerdict, string> = {
  passed: 'Passed',
  failed: 'Wrong answer',
  runtime_error: 'Runtime error: the program crashed during this test',
  timeout: 'Time limit exceeded during this test',
  output_limit: 'Output limit exceeded: the program printed more than 1 MiB',
  not_run: 'Not run: the program stopped at an earlier test',
};

interface Props {
  problem: BuiltProblem;
  language: Language;
  tab: ConsoleTab;
  onTab: (tab: ConsoleTab) => void;
  running: RunMode | null;
  report: ProblemReport | null;
  /** The run couldn't happen at all (e.g. the toolchain failed to load). */
  error: string | null;
  onGoTo: (line: number, column: number | null) => void;
  onRetry: () => void;
  reward: Reward | null;
}

export function ResultConsole(props: Props) {
  return (
    <LanguageContext.Provider value={props.language}>
      <Console {...props} />
    </LanguageContext.Provider>
  );
}

function Console({ problem, language, tab, onTab, running, report, error, onGoTo, onRetry, reward }: Props) {
  const tc = useToolchain(language);
  return (
    <section className={styles.console} aria-label="Test console" data-testid="console">
      <div className={styles.consoleTabs} role="tablist" aria-label="Console">
        {(
          [
            ['tests', 'Testcases'],
            ['result', 'Result'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`console-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`console-panel-${id}`}
            className={styles.consoleTab}
            onClick={() => onTab(id)}
          >
            {label}
            {id === 'result' && report && !running && (
              <span className={styles.dot} data-ok={report.outcome === 'accepted'} aria-hidden />
            )}
          </button>
        ))}
      </div>
      <div
        className={styles.consoleBody}
        role="tabpanel"
        id={`console-panel-${tab}`}
        aria-labelledby={`console-tab-${tab}`}
      >
        {!running && tc.status === 'loading' && <ToolchainBar progress={tc.progress} />}
        {!running && tc.status === 'error' && (
          <div className={styles.consoleMessage} data-testid="toolchain-error">
            <Icon name="alert" />{' '}
            <span>
              The {RUNTIME_NAME[language]} didn't load: {tc.message}
            </span>
            <Button size="sm" onClick={() => loadToolchain(language)}>
              Try again
            </Button>
          </div>
        )}
        {tab === 'tests' ? (
          <TestCases problem={problem} />
        ) : running ? (
          <Running mode={running} />
        ) : error ? (
          <div className={styles.consoleMessage} data-testid="run-error">
            <Icon name="alert" /> <span>{error}</span>
            <Button size="sm" onClick={onRetry}>
              Try again
            </Button>
          </div>
        ) : report ? (
          <>
            {reward && <RewardLine reward={reward} />}
            <Report problem={problem} report={report} onGoTo={onGoTo} />
          </>
        ) : (
          <p className={styles.consoleMessage}>
            Run your code to see results here. <kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs the examples, <kbd>Ctrl</kbd>+
            <kbd>Shift</kbd>+<kbd>Enter</kbd> submits.
          </p>
        )}
      </div>
    </section>
  );
}

function RewardLine({ reward }: { reward: Reward }) {
  return (
    <div className={styles.reward} data-testid="reward">
      {reward.xp > 0 && (
        <span className={styles.xp} data-testid="reward-xp">
          +{reward.xp} XP
        </span>
      )}
      {reward.nextReview && <span className={styles.muted}>Comes back for review in {reward.nextReview}.</span>}
      {reward.fromReview && (
        <Link to="/review" className={buttonClass('secondary', 'sm')} data-testid="back-to-reviews">
          Back to reviews
        </Link>
      )}
    </div>
  );
}

/** Download progress for the toolchain, or a spinner while compiling and running. */
export function Running({ mode }: { mode: RunMode }) {
  const tc = useToolchain(useLang());
  const p = tc.status === 'loading' ? tc.progress : null;
  return (
    <div className={styles.running} aria-live="polite" data-testid="running">
      {tc.status === 'loading' ? (
        <ToolchainBar progress={p} />
      ) : (
        <span>
          <span className={styles.spinner} aria-hidden /> {mode === 'run' ? 'Running the examples…' : 'Submitting…'}
        </span>
      )}
    </div>
  );
}

export function ToolchainBar({ progress }: { progress: { doneBytes: number; totalBytes: number } | null }) {
  const name = RUNTIME_NAME[useLang()];
  const pct = progress && progress.totalBytes ? Math.min(100, (progress.doneBytes / progress.totalBytes) * 100) : 0;
  const downloading = progress && progress.doneBytes < progress.totalBytes;
  return (
    <div className={styles.toolchain} data-testid="toolchain-progress">
      <div className={styles.toolchainText}>
        {downloading && <Whiskers />}
        <span>
          {downloading
            ? `Downloading the ${name}: ${formatMb(progress.doneBytes)} of ${formatMb(progress.totalBytes)}`
            : `Starting the ${name}…`}
          <span className={styles.muted}> · only the first time, then it's cached</span>
        </span>
      </div>
      <div
        className={styles.bar}
        role="progressbar"
        aria-label={`${name} download`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={downloading ? Math.round(pct) : undefined}
      >
        <span style={{ width: downloading ? `${pct}%` : '100%' }} data-indeterminate={!downloading} />
      </div>
    </div>
  );
}

function TestCases({ problem }: { problem: BuiltProblem }) {
  const language = useLang();
  const visible = problem.tests.filter((t) => !t.hidden);
  const [i, setI] = useState(0);
  const t = visible[i];
  return (
    <div data-testid="testcases">
      <div className={styles.cases} role="group" aria-label="Examples">
        {visible.map((_, k) => (
          <button key={k} type="button" className={styles.case} aria-pressed={k === i} onClick={() => setI(k)}>
            Case {k + 1}
          </button>
        ))}
      </div>
      {t && (
        <dl className={styles.io}>
          <IoRows problem={problem} args={t.args} />
          <dt>Expected</dt>
          <dd>
            <code>{valueIn(language)(t.expected)}</code>
          </dd>
        </dl>
      )}
      <p className={styles.muted}>
        Submit also runs {problem.tests.length - visible.length} hidden tests. Your function:{' '}
        <code>{signatureIn(problem, language)}</code>
      </p>
    </div>
  );
}

function IoRows({ problem, args }: { problem: BuiltProblem; args: unknown[] }) {
  const language = useLang();
  return (
    <>
      <dt>Input</dt>
      <dd>
        {formatArgs(problem.signature, args, language, problem.python?.function).map((a) => (
          <code key={a.name} className={styles.arg}>
            {a.name} = {a.value}
          </code>
        ))}
      </dd>
    </>
  );
}

function Report({
  problem,
  report,
  onGoTo,
}: {
  problem: BuiltProblem;
  report: ProblemReport;
  onGoTo: (line: number, column: number | null) => void;
}) {
  const language = useLang();
  const ok = report.outcome === 'accepted';
  const warnings = report.diagnostics.filter((d) => d.severity === 'warning');
  return (
    <div data-testid="run-report" data-outcome={report.outcome} data-mode={report.mode}>
      <div className={styles.reportHead}>
        <strong className={ok ? styles.good : styles.bad} data-testid="run-outcome">
          {report.mode === 'run' && ok
            ? 'Examples passed'
            : language === 'python' && report.outcome === 'compile_error'
              ? 'Syntax error'
              : OUTCOME_LABEL[report.outcome]}
        </strong>
        {report.outcome !== 'compile_error' && (
          <span className={styles.muted}>
            {report.passed} / {report.total} tests passed
          </span>
        )}
        <span className={styles.muted}>
          {language === 'python' ? (
            <>ran in {formatMs(report.timings.runMs)}</>
          ) : (
            <>
              compiled in {formatMs(report.timings.compileMs)}
              {report.outcome !== 'compile_error' && ` · ran in ${formatMs(report.timings.runMs)}`}
            </>
          )}
        </span>
      </div>
      {report.outcome === 'compile_error' ? (
        <CompileErrors problem={problem} report={report} onGoTo={onGoTo} />
      ) : (
        <TestResults problem={problem} report={report} />
      )}
      {report.stderr.trim() && (
        <div className={styles.block}>
          <div className={styles.blockTitle}>stderr</div>
          <pre className={styles.pre}>{report.stderr.trim()}</pre>
        </div>
      )}
      {warnings.length > 0 && report.outcome !== 'compile_error' && (
        <details className={styles.details}>
          <summary>
            {warnings.length} compiler {warnings.length === 1 ? 'warning' : 'warnings'}
          </summary>
          <DiagnosticList list={warnings} onGoTo={onGoTo} />
        </details>
      )}
    </div>
  );
}

function CompileErrors({
  problem,
  report,
  onGoTo,
}: {
  problem: BuiltProblem;
  report: ProblemReport;
  onGoTo: (line: number, column: number | null) => void;
}) {
  const language = useLang();
  const inHarness = report.diagnostics.some((d) => d.inHarness);
  return (
    <>
      {inHarness && (
        <p className={styles.note} data-testid="signature-hint">
          <Icon name="info" size={14} /> The tests call <code>{signatureIn(problem, language)}</code>. Keep the
          function's name{language === 'cpp' ? ', return type' : ''} and parameters as in the starter code.
        </p>
      )}
      <DiagnosticList list={report.diagnostics.filter((d) => d.severity === 'error')} onGoTo={onGoTo} />
      <details className={styles.details}>
        <summary>{language === 'python' ? 'Full error' : 'Full compiler output'}</summary>
        <pre className={styles.pre}>{report.compilerOutput.trim()}</pre>
      </details>
    </>
  );
}

function DiagnosticList({
  list,
  onGoTo,
}: {
  list: Diagnostic[];
  onGoTo: (line: number, column: number | null) => void;
}) {
  return (
    <ul className={styles.diagnostics} data-testid="diagnostics">
      {list.map((d, i) => (
        <li key={i} data-severity={d.severity}>
          {d.line !== null ? (
            <button type="button" className={styles.lineLink} onClick={() => onGoTo(d.line!, d.column)}>
              Line {d.line}
              {d.column ? `:${d.column}` : ''}
            </button>
          ) : (
            <span className={styles.lineLink}>{d.inHarness ? 'Test harness' : 'Library'}</span>
          )}
          <span>
            {d.viaLibrary && <span className={styles.muted}>(inside the standard library) </span>}
            {d.message}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TestResults({ problem, report }: { problem: BuiltProblem; report: ProblemReport }) {
  const value = valueIn(useLang());
  const firstBad = report.tests.findIndex((t) => t.verdict !== 'passed');
  const [i, setI] = useState(firstBad >= 0 ? firstBad : 0);
  const t: TestReport | undefined = report.tests[i];
  const labels = report.tests.map((x, k) => {
    const nth = report.tests.slice(0, k + 1).filter((y) => y.hidden === x.hidden).length;
    return x.hidden ? `Hidden ${nth}` : `Case ${nth}`;
  });
  // Hidden tests show their details only when they fail, so passing ones stay a surprise.
  const showDetails = t && (!t.hidden || t.verdict !== 'passed');
  return (
    <>
      <div className={styles.cases} role="group" aria-label="Tests">
        {report.tests.map((x, k) => (
          <button
            key={k}
            type="button"
            className={styles.case}
            aria-pressed={k === i}
            data-verdict={x.verdict}
            onClick={() => setI(k)}
            title={VERDICT_LABEL[x.verdict]}
          >
            <Icon name={x.verdict === 'passed' ? 'check' : x.verdict === 'not_run' ? 'info' : 'x'} size={12} />
            {labels[k]}
          </button>
        ))}
      </div>
      {t && (
        <div data-testid="test-detail" data-verdict={t.verdict}>
          {t.verdict !== 'passed' && <p className={styles.bad}>{VERDICT_LABEL[t.verdict]}</p>}
          {showDetails ? (
            <dl className={styles.io}>
              <IoRows problem={problem} args={t.args} />
              <dt>Output</dt>
              <dd>
                <code data-testid="actual">{t.actual === undefined ? '—' : value(t.actual)}</code>
              </dd>
              <dt>Expected</dt>
              <dd>
                <code>{value(t.expected)}</code>
              </dd>
              {t.stdout && (
                <>
                  <dt>Stdout</dt>
                  <dd>
                    <pre className={styles.pre}>{t.stdout}</pre>
                  </dd>
                </>
              )}
            </dl>
          ) : (
            <p className={styles.muted}>Hidden test passed.</p>
          )}
          {showDetails && t.verdict === 'failed' && t.explanation && <p className={styles.muted}>{t.explanation}</p>}
        </div>
      )}
    </>
  );
}
