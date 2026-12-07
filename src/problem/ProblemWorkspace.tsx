import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useSearchParams } from 'react-router';
import { useLayout } from '../app/layout';
import { useElementWidth } from '../hooks/useElementWidth';
import { Button } from '../components/Button/Button';
import { CodeEditor, type CodeEditorHandle, type EditorDiagnostic } from '../components/CodeEditor';
import { Icon } from '../components/Icon/Icon';
import { Modal, ModalClose } from '../components/Modal/Modal';
import { useToast } from '../components/Toast/toast';
import { LANGUAGE_LABEL, LANGUAGE_VERSION_LABEL, type Language } from '../content/language';
import { problemLanguage, problemLanguages } from '../content/resolve';
import type { BuiltLesson, BuiltProblem } from '../content/schema';
import { useLanguage } from '../content/useLanguage';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import type { LocalRow } from '../db/types';
import { useTimeZone } from '../progress/hooks';
import { useLiveQuery } from '../progress/useLiveQuery';
import { runProblem, type ProblemReport, type RunMode } from '../runner/problemRun';
import { useNow } from '../srs/hooks';
import { formatInterval } from '../srs/scheduler';
import { ResultConsole, type ConsoleTab, type Reward } from './ResultConsole';
import { StatementPane, type LeftTab } from './StatementPane';
import {
  createProblemScheduler,
  getProblemItem,
  getSubmission,
  getSubmissions,
  giveUp,
  isDueToday,
  recordSubmit,
  RESOLVE_XP,
  revealHints,
  saveCode,
  SOLVE_XP,
  SOLVE_XP_HINTED,
  startResolve,
  type AttemptResult,
} from './submission';
import { loadToolchain, runnerFor, RUNTIME_NAME, useToolchain } from './toolchain';
import { useSplit } from './useSplit';
import styles from './Workspace.module.css';

const LOADING = Symbol('loading');
const SAVE_DELAY_MS = 600;

type Props = { lesson: BuiltLesson & { problem: BuiltProblem } };

/** The coding step of a lesson: statement, editor and test console. Remount it (key) when the owner changes. */
/** Below this workspace width, the problem, code and result are tabs rather than side by side. */
const STACK_BELOW = 760;

export function ProblemWorkspace({ lesson }: Props) {
  const [preferred] = useLanguage();
  // Opens in the learner's language when the problem has it; the toolbar switches for this visit.
  const [language, setLanguage] = useState<Language>(() => problemLanguage(lesson.problem, preferred));
  return <LanguageWorkspace key={language} lesson={lesson} language={language} onLanguage={setLanguage} />;
}

type LanguageProps = Props & { language: Language; onLanguage: (l: Language) => void };

function LanguageWorkspace({ lesson, language, onLanguage }: LanguageProps) {
  const owner = useDataOwner();
  const db = localDb();
  const problemId = lesson.problem.id;
  const rows = useLiveQuery(() => getSubmissions(db, owner, problemId), [db, owner, problemId], LOADING);
  // The saved code, read once so the editor starts with it (later saves come from the editor itself).
  const [initial, setInitial] = useState<string | null | typeof LOADING>(LOADING);
  useEffect(() => {
    let live = true;
    void getSubmission(db, owner, problemId, language).then((r) => live && setInitial(r?.code || null));
    return () => {
      live = false;
    };
  }, [db, owner, problemId, language]);
  if (initial === LOADING || rows === LOADING) return null;
  return (
    <Workspace
      lesson={lesson}
      language={language}
      onLanguage={onLanguage}
      initialCode={initial ?? lesson.problem.starter[language]!}
      rows={rows}
    />
  );
}

type Mobile = 'problem' | 'code' | 'console';

function Workspace({
  lesson,
  language,
  onLanguage,
  initialCode,
  rows: subs,
}: LanguageProps & { initialCode: string; rows: LocalRow<'submissions'>[] }) {
  const problem = lesson.problem;
  const row = subs.find((r) => r.language === language) ?? null;
  /** Solved or given up in some language: the solution is unlocked and solving earns no more XP. */
  const done = subs.some((r) => r.solved_at || r.gave_up_at);
  const owner = useDataOwner();
  const db = localDb();
  const { isMobile } = useLayout();
  // Side by side needs room; in a narrow or half-screen window (or with both side panels open) the problem, code
  // and result become tabs instead. Measured on the workspace itself, so the side panels count.
  const [frame, frameWidth] = useElementWidth<HTMLDivElement>();
  const stacked = isMobile || (frameWidth > 0 && frameWidth < STACK_BELOW);
  const toolchain = useToolchain(language);
  const timeZone = useTimeZone();
  const toast = useToast();
  const scheduler = useMemo(() => createProblemScheduler(), []);
  const ref = useMemo(
    () => ({ id: problem.id, lessonId: lesson.id, version: problem.version, language }),
    [problem.id, problem.version, lesson.id, language],
  );

  // Re-solve mode (?resolve=1, from the review queue): start from scratch; the result reviews the problem.
  const [params, setParams] = useSearchParams();
  const [resolving, setResolving] = useState(() => params.get('resolve') === '1');
  const resolvingRef = useRef(resolving);
  useEffect(() => {
    resolvingRef.current = resolving;
  }, [resolving]);
  const item = useLiveQuery(() => getProblemItem(db, owner, lesson.id), [db, owner, lesson.id], null);
  const now = useNow();
  const due = !!item && isDueToday(item, now, timeZone);
  const [reward, setReward] = useState<Reward | null>(null);

  const [code, setCode] = useState(initialCode);
  const codeRef = useRef(code);
  useEffect(() => {
    codeRef.current = code;
  }, [code]);
  const [running, setRunning] = useState<RunMode | null>(null);
  const [report, setReport] = useState<ProblemReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<ConsoleTab>('tests');
  const [mobile, setMobile] = useState<Mobile>('problem');
  const [leftTab, setLeftTab] = useState<LeftTab>('description');
  const [resetOpen, setResetOpen] = useState(false);
  const editor = useRef<CodeEditorHandle | null>(null);
  const setHandle = useCallback((h: CodeEditorHandle | null) => (editor.current = h), []);

  // Nothing downloads until a coding step is opened; from then on the toolchain stays warm for the session.
  useEffect(() => loadToolchain(language), [language]);

  // Autosave the code a moment after typing stops, and on leaving the page.
  const lastSaved = useRef(initialCode);
  useEffect(() => {
    if (code === lastSaved.current) return;
    const id = setTimeout(() => {
      lastSaved.current = code;
      void saveCode(db, owner, problem.id, language, code);
    }, SAVE_DELAY_MS);
    return () => clearTimeout(id);
  }, [code, db, owner, problem.id, language]);
  useEffect(
    () => () => {
      if (codeRef.current !== lastSaved.current) void saveCode(db, owner, problem.id, language, codeRef.current);
    },
    [db, owner, problem.id, language],
  );

  const context = () => ({ now: new Date(), timeZone, scheduler, resolving: resolvingRef.current });

  /** After an accepted Submit or a give-up: show what it earned, and end a re-solve. */
  const finishAttempt = (r: AttemptResult) => {
    const fromReview = resolvingRef.current;
    const next = r.review ? formatInterval(new Date(), new Date(r.review.due)) : null;
    if (r.xp || r.review) setReward({ xp: r.xp, firstSolve: r.firstSolve, nextReview: next, fromReview });
    if (r.xp)
      toast({
        title: `+${r.xp} XP`,
        description: r.firstSolve ? `Solved ${problem.title}` : `Re-solved ${problem.title}`,
        tone: 'success',
      });
    if (fromReview) {
      resolvingRef.current = false;
      setResolving(false);
      setParams({}, { replace: true });
    }
  };

  const beginResolve = async () => {
    const starter = problem.starter[language]!;
    await startResolve(db, owner, problem.id, language, starter);
    lastSaved.current = starter;
    setCode(starter);
    setReport(null);
    setReward(null);
    setTab('tests');
    setLeftTab('description');
    resolvingRef.current = true;
    setResolving(true);
    setParams({ resolve: '1' }, { replace: true });
  };

  const busy = useRef(false);
  const run = useCallback(
    async (mode: RunMode) => {
      if (busy.current) return;
      busy.current = true;
      const source = codeRef.current;
      setRunning(mode);
      setError(null);
      setTab('result');
      if (stacked) setMobile('console');
      loadToolchain(language);
      try {
        const r = await runProblem(runnerFor(language), problem, source, mode, undefined, language);
        setReward(null);
        if (mode === 'submit') {
          const attempt = await recordSubmit(db, owner, ref, source, r.outcome, context());
          if (r.outcome === 'accepted') finishAttempt(attempt);
        }
        lastSaved.current = source;
        setReport(r);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        busy.current = false;
        setRunning(null);
      }
    },
    // context and finishAttempt only read refs and stable values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db, owner, problem, ref, stacked, language],
  );

  // Ctrl+Enter runs, Ctrl+Shift+Enter submits, from anywhere on the page (the editor handles its own).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey) || e.altKey) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      void run(e.shiftKey ? 'submit' : 'run');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  const editorKeys = useMemo(
    () => [
      { key: 'Mod-Enter', run: () => void run('run') },
      { key: 'Mod-Shift-Enter', run: () => void run('submit') },
    ],
    [run],
  );

  const markers: EditorDiagnostic[] = useMemo(
    () =>
      (report?.diagnostics ?? [])
        .filter((d) => d.line !== null)
        .map((d) => ({ line: d.line!, column: d.column, severity: d.severity, message: d.message })),
    [report],
  );

  const goTo = useCallback(
    (line: number, column: number | null) => {
      if (stacked) setMobile('code');
      // On mobile the editor mounts when its tab shows; give it a frame.
      requestAnimationFrame(() => editor.current?.goTo(line, column));
    },
    [stacked],
  );

  const root = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const cols = useSplit('keo.workspace.cols', root, { axis: 'x', initial: 0.42, min: 0.25, max: 0.7 });
  const rows = useSplit('keo.workspace.rows', right, { axis: 'y', initial: 0.62, min: 0.25, max: 0.85 });

  const statement = (
    <StatementPane
      lesson={lesson}
      row={row}
      rows={subs}
      language={language}
      tab={leftTab}
      onTab={setLeftTab}
      onRevealHint={(n) => void revealHints(db, owner, problem.id, language, codeRef.current, n)}
      onGiveUp={() =>
        void giveUp(db, owner, ref, context()).then((r) => {
          if (!r) return;
          finishAttempt(r);
          setLeftTab('solution');
        })
      }
      resolving={resolving}
      xpNote={
        resolving
          ? due
            ? `Re-solving it earns ${RESOLVE_XP} XP. Hints are fine, but they count as a harder recall.`
            : null
          : done
            ? null
            : `Solving it without hints earns ${SOLVE_XP} XP; with hints, ${SOLVE_XP_HINTED} XP.`
      }
      banner={
        resolving ? (
          <div className={styles.banner} data-testid="resolve-banner">
            <Icon name="cards" size={16} />
            <span>
              {due
                ? 'Review: solve it again from scratch. Your earlier solution stays hidden until you finish.'
                : "Practice from scratch. This problem isn't due, so this attempt won't change its schedule."}
            </span>
          </div>
        ) : due && done ? (
          <div className={styles.banner} data-testid="due-banner">
            <Icon name="cards" size={16} />
            <span>This problem is due for review. Solve it again from scratch for {RESOLVE_XP} XP.</span>
            <Button size="sm" variant="primary" onClick={() => void beginResolve()} data-testid="begin-resolve">
              Re-solve
            </Button>
          </div>
        ) : null
      }
    />
  );

  const toolbar = (
    <div className={styles.toolbar}>
      <LanguagePicker problem={problem} language={language} onLanguage={onLanguage} disabled={!!running || resolving} />
      <ToolchainStatus language={language} />
      <span className={styles.spacer} />
      <Button size="sm" variant="ghost" onClick={() => setResetOpen(true)} disabled={!!running}>
        Reset
      </Button>
      <Button
        size="sm"
        onClick={() => void run('run')}
        disabled={!!running}
        title="Run the examples (Ctrl+Enter)"
        data-testid="run"
      >
        <Icon name="code" size={14} /> Run
      </Button>
      <Button
        size="sm"
        variant="primary"
        onClick={() => void run('submit')}
        disabled={!!running}
        title="Run all tests, hidden ones too (Ctrl+Shift+Enter)"
        data-testid="submit"
      >
        Submit
      </Button>
    </div>
  );

  const editorPane = (
    <div className={styles.editorWrap}>
      <CodeEditor
        value={code}
        onChange={setCode}
        keys={editorKeys}
        label={`Your solution to ${problem.title}`}
        language={language}
        height="100%"
        minHeight="0"
        diagnostics={markers}
        handle={setHandle}
        className={styles.editor}
      />
    </div>
  );

  const consolePane = (
    <ResultConsole
      problem={problem}
      language={language}
      tab={tab}
      onTab={setTab}
      running={running}
      report={report}
      error={error}
      onGoTo={goTo}
      onRetry={() => void run(report?.mode ?? 'run')}
      reward={reward}
    />
  );

  const resetModal = (
    <Modal
      open={resetOpen}
      onOpenChange={setResetOpen}
      title="Reset your code?"
      description="This replaces your code with the starter code."
      footer={
        <>
          <ModalClose asChild>
            <Button>Cancel</Button>
          </ModalClose>
          <Button
            variant="danger"
            onClick={() => {
              setCode(problem.starter[language]!);
              setResetOpen(false);
            }}
            data-testid="confirm-reset"
          >
            Reset
          </Button>
        </>
      }
    />
  );

  if (stacked) {
    const tabs: [Mobile, ReactNode][] = [
      ['problem', 'Problem'],
      ['code', 'Code'],
      ['console', 'Result'],
    ];
    // ←/→ move between the tabs, as in any tab list.
    const onTabKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const i = tabs.findIndex(([id]) => id === mobile);
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length][0];
      setMobile(next);
      e.currentTarget.querySelector<HTMLElement>(`[data-tab="${next}"]`)?.focus();
    };
    return (
      <div ref={frame} className={styles.frame}>
        <div className={styles.mobile} data-testid="workspace" data-layout="stacked" data-toolchain={toolchain.status}>
          <div className={styles.mobileTabs} role="tablist" aria-label="Workspace" onKeyDown={onTabKey}>
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mobile === id}
                tabIndex={mobile === id ? 0 : -1}
                className={styles.consoleTab}
                onClick={() => setMobile(id)}
                data-tab={id}
              >
                {label}
              </button>
            ))}
            {!isMobile && <span className={styles.stackedHint}>Widen the window to see them side by side</span>}
          </div>
          {mobile === 'problem' && statement}
          {mobile === 'code' && (
            <div className={styles.right}>
              {toolbar}
              {editorPane}
            </div>
          )}
          {mobile === 'console' && (
            <div className={styles.right}>
              {toolbar}
              {consolePane}
            </div>
          )}
          {resetModal}
        </div>
      </div>
    );
  }

  return (
    <div ref={frame} className={styles.frame}>
      <div
        ref={root}
        className={styles.workspace}
        style={{ gridTemplateColumns: `${cols.size * 100}% 6px minmax(0, 1fr)` }}
        data-testid="workspace"
        data-layout="split"
        data-toolchain={toolchain.status}
      >
        {statement}
        <div className={styles.handleX} aria-label="Resize the problem pane" {...cols.handleProps} />
        <div ref={right} className={styles.right}>
          {toolbar}
          <div className={styles.split} style={{ flexGrow: rows.size }}>
            {editorPane}
          </div>
          <div className={styles.handleY} aria-label="Resize the console" {...rows.handleProps} />
          <div className={styles.split} style={{ flexGrow: 1 - rows.size }}>
            {consolePane}
          </div>
        </div>
        {resetModal}
      </div>
    </div>
  );
}

/** The language label, or a switch when the problem comes in more than one language. */
function LanguagePicker({
  problem,
  language,
  onLanguage,
  disabled,
}: {
  problem: BuiltProblem;
  language: Language;
  onLanguage: (l: Language) => void;
  disabled: boolean;
}) {
  const langs = problemLanguages(problem);
  if (langs.length < 2) return <span className={styles.lang}>{LANGUAGE_VERSION_LABEL[language]}</span>;
  return (
    <select
      className={styles.langSelect}
      value={language}
      onChange={(e) => onLanguage(e.target.value as Language)}
      disabled={disabled}
      aria-label="Language"
      title={disabled ? 'Finish the current run or re-solve to switch language' : 'Your code is kept for each language'}
      data-testid="language-select"
    >
      {langs.map((l) => (
        <option key={l} value={l}>
          {l === language ? LANGUAGE_VERSION_LABEL[l] : LANGUAGE_LABEL[l]}
        </option>
      ))}
    </select>
  );
}

/** A compact runtime status next to the language label. */
function ToolchainStatus({ language }: { language: Language }) {
  const tc = useToolchain(language);
  if (tc.status === 'ready' || tc.status === 'idle') return null;
  if (tc.status === 'error')
    return (
      <span className={styles.tcStatus} data-state="error" title={tc.message}>
        <Icon name="alert" size={12} /> {language === 'python' ? 'Python failed to load' : 'Compiler failed to load'}
      </span>
    );
  const p = tc.progress;
  const pct = p && p.totalBytes ? Math.round((p.doneBytes / p.totalBytes) * 100) : null;
  return (
    <span className={styles.tcStatus} data-state="loading" data-testid="toolchain-status">
      <span className={styles.spinner} aria-hidden />
      {pct !== null && pct < 100
        ? `Downloading ${RUNTIME_NAME[language]} ${pct}%`
        : `Starting ${RUNTIME_NAME[language]}…`}
    </span>
  );
}
