import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useLayout } from '../app/layout';
import { Button } from '../components/Button/Button';
import { CodeEditor, type CodeEditorHandle, type EditorDiagnostic } from '../components/CodeEditor';
import { Icon } from '../components/Icon/Icon';
import { MarkdownNote } from '../components/Markdown';
import { Modal, ModalClose } from '../components/Modal/Modal';
import type { BuiltLesson, BuiltProblem } from '../content/schema';
import { localDb } from '../db/localDb';
import { useDataOwner } from '../db/owner';
import type { LocalRow } from '../db/types';
import { useLiveQuery } from '../progress/useLiveQuery';
import { sharedCppRunner } from '../runner/cpp/cppRunner';
import { runProblem, type ProblemReport, type RunMode } from '../runner/problemRun';
import { ResultConsole, type ConsoleTab } from './ResultConsole';
import { getSubmission, recordSubmit, saveCode } from './submission';
import { loadToolchain, useToolchain } from './toolchain';
import { useSplit } from './useSplit';
import styles from './Workspace.module.css';

const LOADING = Symbol('loading');
const SAVE_DELAY_MS = 600;

type Props = { lesson: BuiltLesson & { problem: BuiltProblem } };

/** The coding step of a lesson: statement, editor and test console. Remount it (key) when the owner changes. */
export function ProblemWorkspace({ lesson }: Props) {
  const owner = useDataOwner();
  const db = localDb();
  const problemId = lesson.problem.id;
  const row = useLiveQuery(() => getSubmission(db, owner, problemId), [db, owner, problemId], LOADING);
  // The saved code, read once so the editor starts with it (later saves come from the editor itself).
  const [initial, setInitial] = useState<string | null | typeof LOADING>(LOADING);
  useEffect(() => {
    let live = true;
    void getSubmission(db, owner, problemId).then((r) => live && setInitial(r?.code || null));
    return () => {
      live = false;
    };
  }, [db, owner, problemId]);
  if (initial === LOADING || row === LOADING) return null;
  return <Workspace lesson={lesson} initialCode={initial ?? lesson.problem.starter.cpp} row={row ?? null} />;
}

type Mobile = 'problem' | 'code' | 'console';

function Workspace({ lesson, initialCode, row }: Props & { initialCode: string; row: LocalRow<'submissions'> | null }) {
  const problem = lesson.problem;
  const owner = useDataOwner();
  const db = localDb();
  const { isMobile } = useLayout();
  const toolchain = useToolchain();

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
  const [resetOpen, setResetOpen] = useState(false);
  const editor = useRef<CodeEditorHandle | null>(null);
  const setHandle = useCallback((h: CodeEditorHandle | null) => (editor.current = h), []);

  // Nothing downloads until a coding step is opened; from then on the toolchain stays warm for the session.
  useEffect(() => loadToolchain(), []);

  // Autosave the code a moment after typing stops, and on leaving the page.
  const lastSaved = useRef(initialCode);
  useEffect(() => {
    if (code === lastSaved.current) return;
    const id = setTimeout(() => {
      lastSaved.current = code;
      void saveCode(db, owner, problem.id, code);
    }, SAVE_DELAY_MS);
    return () => clearTimeout(id);
  }, [code, db, owner, problem.id]);
  useEffect(
    () => () => {
      if (codeRef.current !== lastSaved.current) void saveCode(db, owner, problem.id, codeRef.current);
    },
    [db, owner, problem.id],
  );

  const busy = useRef(false);
  const run = useCallback(
    async (mode: RunMode) => {
      if (busy.current) return;
      busy.current = true;
      const source = codeRef.current;
      setRunning(mode);
      setError(null);
      setTab('result');
      if (isMobile) setMobile('console');
      loadToolchain();
      try {
        const r = await runProblem(sharedCppRunner(), problem, source, mode);
        if (mode === 'submit') await recordSubmit(db, owner, problem.id, source, r.outcome);
        lastSaved.current = source;
        setReport(r);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        busy.current = false;
        setRunning(null);
      }
    },
    [db, owner, problem, isMobile],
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
      if (isMobile) setMobile('code');
      // On mobile the editor mounts when its tab shows; give it a frame.
      requestAnimationFrame(() => editor.current?.goTo(line, column));
    },
    [isMobile],
  );

  const root = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const cols = useSplit('keo.workspace.cols', root, { axis: 'x', initial: 0.42, min: 0.25, max: 0.7 });
  const rows = useSplit('keo.workspace.rows', right, { axis: 'y', initial: 0.62, min: 0.25, max: 0.85 });

  const solved = !!row?.solved_at;

  const statement = (
    <section className={styles.left} aria-label="Problem">
      <header className={styles.problemHead}>
        <Link to={`/lesson/${lesson.id}`} className={styles.back}>
          <Icon name="chevronRight" size={14} className={styles.backIcon} /> {lesson.title}
        </Link>
        <h1 className={styles.problemTitle}>{problem.title}</h1>
        <div className={styles.meta}>
          <span className={styles.difficulty} data-difficulty={problem.difficulty}>
            {problem.difficulty}
          </span>
          {problem.tags.map((t) => (
            <span key={t} className={styles.tag}>
              {t}
            </span>
          ))}
          {solved && (
            <span className={styles.solved} data-testid="solved-badge">
              <Icon name="check" size={12} /> Solved
            </span>
          )}
        </div>
      </header>
      <div className={styles.leftBody}>
        <MarkdownNote source={problem.statement} />
      </div>
    </section>
  );

  const toolbar = (
    <div className={styles.toolbar}>
      <span className={styles.lang}>C++20</span>
      <ToolchainStatus />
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
      tab={tab}
      onTab={setTab}
      running={running}
      report={report}
      error={error}
      onGoTo={goTo}
      onRetry={() => void run(report?.mode ?? 'run')}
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
              setCode(problem.starter.cpp);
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

  if (isMobile) {
    const tabs: [Mobile, ReactNode][] = [
      ['problem', 'Problem'],
      ['code', 'Code'],
      ['console', 'Result'],
    ];
    return (
      <div className={styles.mobile} data-testid="workspace" data-toolchain={toolchain.status}>
        <div className={styles.mobileTabs} role="tablist" aria-label="Workspace">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mobile === id}
              className={styles.consoleTab}
              onClick={() => setMobile(id)}
            >
              {label}
            </button>
          ))}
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
    );
  }

  return (
    <div
      ref={root}
      className={styles.workspace}
      style={{ gridTemplateColumns: `${cols.size * 100}% 6px minmax(0, 1fr)` }}
      data-testid="workspace"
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
  );
}

/** A compact compiler status next to the language label. */
function ToolchainStatus() {
  const tc = useToolchain();
  if (tc.status === 'ready' || tc.status === 'idle') return null;
  if (tc.status === 'error')
    return (
      <span className={styles.tcStatus} data-state="error" title={tc.message}>
        <Icon name="alert" size={12} /> Compiler failed to load
      </span>
    );
  const p = tc.progress;
  const pct = p && p.totalBytes ? Math.round((p.doneBytes / p.totalBytes) * 100) : null;
  return (
    <span className={styles.tcStatus} data-state="loading" data-testid="toolchain-status">
      <span className={styles.spinner} aria-hidden />
      {pct !== null && pct < 100 ? `Downloading compiler ${pct}%` : 'Starting compiler…'}
    </span>
  );
}
