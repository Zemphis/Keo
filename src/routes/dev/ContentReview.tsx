import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button } from '../../components/Button/Button';
import { Callout } from '../../components/Callout/Callout';
import { MarkdownNote } from '../../components/Markdown';
import { Modal, ModalClose } from '../../components/Modal/Modal';
import { Tabs } from '../../components/Tabs/Tabs';
import { useToast } from '../../components/Toast/toast';
import { reviewApi, type ReviewCheckResponse, type ReviewDraft, type ReviewDraftSummary } from '../../content/review';
import { LANGUAGE_LABEL, PYTHON_VARIANT_FILES, type Language } from '../../content/language';
import { problemLanguages, problemText, resolveLesson } from '../../content/resolve';
import type { BuiltLesson, Card, Drill } from '../../content/schema';
import { formatArgs, signatureIn } from '../../problem/format';
import styles from './ContentReview.module.css';

const fence = (lang: string, code: string) => `~~~${lang}\n${code.replace(/\n$/, '')}\n~~~`;

function DrillPreview({ drill }: { drill: Drill }) {
  let body: string;
  switch (drill.type) {
    case 'mcq':
    case 'complexity-pick':
      body =
        (drill.type === 'complexity-pick' && drill.code ? fence(drill.language, drill.code) + '\n\n' : '') +
        drill.choices
          .map((c, i) => `- ${i === drill.answer ? '**✓ ' : ''}${c}${i === drill.answer ? '**' : ''}`)
          .join('\n') +
        (drill.type === 'complexity-pick' ? `\n\n_Measure: ${drill.measure}_` : '');
      break;
    case 'fill-blank':
      body = drill.text
        .split('___')
        .map((part, i) => (i === 0 ? part : `**[${drill.blanks[i - 1].join(' / ')}]**${part}`))
        .join('');
      break;
    case 'order-lines':
      body = fence(drill.language, drill.lines.join('\n'));
      break;
    case 'predict-output':
      body = `${fence(drill.language, drill.code)}\n\nAnswer:\n\n${fence('text', drill.answer)}`;
      break;
  }
  return (
    <div className={styles.item}>
      <div className={styles.itemMeta}>
        {drill.type} · <code>{drill.id}</code>
      </div>
      <MarkdownNote
        source={`${drill.prompt}\n\n${body}\n\n> [!success]- Explanation\n> ${drill.explanation.replace(/\n/g, '\n> ')}`}
      />
    </div>
  );
}

function CardPreview({ card }: { card: Card }) {
  let front: string;
  let back: string;
  switch (card.type) {
    case 'basic':
      [front, back] = [card.front, card.back];
      break;
    case 'cloze':
      front = card.text.replace(/\{\{(.+?)\}\}/g, '[…]');
      back = card.text.replace(/\{\{(.+?)\}\}/g, '**$1**') + (card.extra ? `\n\n${card.extra}` : '');
      break;
    case 'code-recall':
      [front, back] = [card.front, fence(card.language, card.back)];
      break;
    case 'complexity-recall':
      front = card.front + (card.code ? `\n\n${fence(card.language, card.code)}` : '');
      back = `Time ${card.time} · Space ${card.space}${card.explanation ? `\n\n${card.explanation}` : ''}`;
      break;
  }
  return (
    <div className={styles.item}>
      <div className={styles.itemMeta}>
        {card.type} · <code>{card.id}</code>
      </div>
      <div className={styles.cardSides}>
        <MarkdownNote source={front} />
        <MarkdownNote source={back} />
      </div>
    </div>
  );
}

function ProblemPreview({ lesson, language }: { lesson: BuiltLesson; language: Language }) {
  const p = lesson.problem;
  if (!p) return <p className={styles.muted}>This lesson has no problem.</p>;
  if (p.starter[language] === undefined)
    return <p className={styles.muted}>This problem has no {LANGUAGE_LABEL[language]} version yet.</p>;
  const sig = signatureIn(p, language);
  const text = problemText(p, language);
  const limit = language === 'python' && p.python ? p.python.timeLimitMs : p.timeLimitMs;
  const args = (values: unknown[]) =>
    formatArgs(p.signature, values, language, p.python?.function)
      .map((a) => `${a.name}=${a.value}`)
      .join(', ');
  const tests = p.tests
    .map(
      (t, i) =>
        `| ${i} | ${t.hidden ? 'hidden' : 'visible'} | \`${args(t.args).slice(0, 300)}\` | \`${JSON.stringify(t.expected).slice(0, 200)}\` |`,
    )
    .join('\n');
  const source = `## ${p.title}

_${p.difficulty}_ · ${p.tags.map((t) => `\`${t}\``).join(' ')} · compare: ${p.compare.mode}${p.compare.output ? ` (${p.compare.output})` : ''} · ${limit} ms

${fence(language, sig)}

${text.statement}

## Tests

| # | | args | expected |
| - | - | - | - |
${tests}

## Hints

${text.hints.map((h, i) => `${i + 1}. ${h.replace(/\n/g, ' ')}`).join('\n')}

## Starter

${fence(language, p.starter[language] ?? '')}

## Reference solution

${fence(language, p.solution[language] ?? '')}

## Editorial

${text.editorial}`;
  return <MarkdownNote source={source} />;
}

function FilesEditor({ draft, onSaved }: { draft: ReviewDraft; onSaved: (d: ReviewDraft) => void }) {
  const toast = useToast();
  // An overlay draft can add any Python variant file it doesn't have yet (saving creates it).
  const paths = [
    ...Object.keys(draft.files),
    ...(draft.overlay ? PYTHON_VARIANT_FILES.filter((p) => !(p in draft.files)) : []),
  ];
  const [path, setPath] = useState(paths[0] ?? 'notes.md');
  const [text, setText] = useState(draft.files[path] ?? '');
  const [saving, setSaving] = useState(false);
  const dirty = text !== (draft.files[path] ?? '');

  const open = (p: string) => {
    if (dirty && !window.confirm('Discard unsaved changes to this file?')) return;
    setPath(p);
    setText(draft.files[p] ?? '');
  };
  const save = async () => {
    setSaving(true);
    try {
      onSaved(await reviewApi.save(draft.id, path, text));
      toast({ title: `Saved ${path}`, tone: 'success', duration: 2000 });
    } catch (e) {
      toast({ title: 'Save failed', description: (e as Error).message, tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };
  const fileIssues = draft.issues.filter((i) => i.file === path || i.file.startsWith(`${path}`));

  return (
    <div className={styles.editor}>
      <div className={styles.fileList} role="listbox" aria-label="Files">
        {paths.map((p) => (
          <button
            key={p}
            type="button"
            role="option"
            aria-selected={p === path}
            className={styles.fileButton}
            onClick={() => open(p)}
          >
            {p in draft.files ? p : `+ ${p}`}
            {draft.issues.some((i) => i.file === p) && <span className={styles.dot} aria-label="has problems" />}
          </button>
        ))}
      </div>
      <div className={styles.editorMain}>
        <textarea
          className={styles.textarea}
          value={text}
          spellCheck={path.endsWith('.md')}
          aria-label={`Contents of ${path}`}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
              e.preventDefault();
              if (dirty) void save();
            }
          }}
        />
        <div className={styles.editorBar}>
          <Button variant="primary" size="sm" disabled={!dirty || saving} onClick={() => void save()}>
            {saving ? 'Saving…' : 'Save (Ctrl+S)'}
          </Button>
          {fileIssues.length > 0 && <span className={styles.bad}>{fileIssues.length} problem(s) in this file</span>}
        </div>
      </div>
    </div>
  );
}

function Checklist({
  items,
  checked,
  onChange,
}: {
  items: string[];
  checked: boolean[];
  onChange: (c: boolean[]) => void;
}) {
  return (
    <ul className={styles.checklist}>
      {items.map((label, i) => (
        <li key={label}>
          <label>
            <input
              type="checkbox"
              checked={checked[i] ?? false}
              onChange={(e) => onChange(items.map((_, j) => (j === i ? e.target.checked : (checked[j] ?? false))))}
            />
            {label}
          </label>
        </li>
      ))}
    </ul>
  );
}

function DraftView({ id, onChanged }: { id: string; onChanged: () => void }) {
  const toast = useToast();
  const [draft, setDraft] = useState<ReviewDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [check, setCheck] = useState<ReviewCheckResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState<boolean[]>([]);
  const [busy, setBusy] = useState(false);
  const [previewLanguage, setPreviewLanguage] = useState<Language>('python');

  useEffect(() => {
    let live = true;
    reviewApi.get(id).then(
      (d) => live && setDraft(d),
      (e: Error) => live && setError(e.message),
    );
    return () => {
      live = false;
    };
  }, [id]);

  const runCheck = async () => {
    setChecking(true);
    try {
      setCheck(await reviewApi.check(id));
    } catch (e) {
      toast({ title: 'Check failed', description: (e as Error).message, tone: 'danger' });
    } finally {
      setChecking(false);
    }
  };

  if (error)
    return (
      <Callout type="danger" title="Couldn't load the draft">
        {error}
      </Callout>
    );
  if (!draft) return <p className={styles.muted}>Loading…</p>;

  const items = [
    'I read the notes; they are accurate and pitched right',
    'Every drill and card is correct and unambiguous',
    ...(draft.kind === 'coding'
      ? ['The problem is original: not copied or lightly reworded from LeetCode or any other source']
      : []),
  ];
  const allChecked = items.every((_, i) => checked[i]);
  const canApprove = !!draft.lesson && draft.issues.length === 0 && check?.ok === true && allChecked;

  const approve = async () => {
    setBusy(true);
    try {
      await reviewApi.approve(id);
      toast({ title: `Approved ${draft.title}`, description: 'Moved into content/. Commit it.', tone: 'success' });
      onChanged();
    } catch (e) {
      toast({ title: 'Approval refused', description: (e as Error).message, tone: 'danger', duration: 8000 });
    } finally {
      setBusy(false);
    }
  };
  const discard = async () => {
    await reviewApi.discard(id);
    toast({ title: `Discarded ${draft.title}`, description: 'Moved to content/_drafts/_discarded/.' });
    onChanged();
  };
  const onSaved = (d: ReviewDraft) => {
    setDraft(d);
    setCheck(null);
    onChanged();
  };

  const base = draft.lesson;
  const hasPython =
    !!base &&
    !base.language &&
    (!!base.variants?.python || (!!base.problem && problemLanguages(base.problem).includes('python')));
  const shownLanguage: Language = base?.language ?? (hasPython ? previewLanguage : 'cpp');
  const lesson = base && resolveLesson(base, shownLanguage);
  const preview: ReactNode = lesson ? (
    <>
      {hasPython && (
        <div className={styles.row} role="group" aria-label="Preview language">
          {(['cpp', 'python'] as const).map((l) => (
            <Button
              key={l}
              size="sm"
              variant={l === shownLanguage ? 'primary' : 'ghost'}
              onClick={() => setPreviewLanguage(l)}
              aria-pressed={l === shownLanguage}
            >
              {LANGUAGE_LABEL[l]}
            </Button>
          ))}
          {lesson.fallback && (
            <span className={styles.muted}>No Python notes yet: notes, drills and cards are shown in C++.</span>
          )}
        </div>
      )}
      <Tabs
        label="Preview sections"
        items={[
          { value: 'notes', label: 'Notes', content: <MarkdownNote source={lesson.notes} /> },
          {
            value: 'drills',
            label: `Drills (${lesson.drills.length})`,
            content: lesson.drills.map((d) => <DrillPreview key={d.id} drill={d} />),
          },
          {
            value: 'cards',
            label: `Cards (${lesson.cards.length})`,
            content: lesson.cards.map((c) => <CardPreview key={c.id} card={c} />),
          },
          ...(lesson.problem
            ? [
                {
                  value: 'problem',
                  label: 'Problem',
                  content: <ProblemPreview lesson={lesson} language={shownLanguage} />,
                },
              ]
            : []),
        ]}
      />
    </>
  ) : (
    <Callout type="warning" title="Fix the problems below to see the preview" />
  );

  return (
    <div className={styles.draft}>
      <header className={styles.draftHeader}>
        <div>
          <div className={styles.itemMeta}>
            {draft.track} › {draft.unit} · {draft.kind} · <code>{draft.id}</code>
          </div>
          <h1 className={styles.draftTitle}>{draft.title}</h1>
          {draft.brief && <p className={styles.muted}>{draft.brief}</p>}
          {draft.overlay && (
            <Callout type="info" title="Adds files to an approved lesson">
              This draft has no notes.md, so its files are laid over the approved lesson. Approving copies them in; any
              file they replace is kept in content/_drafts/_replaced/.
            </Callout>
          )}
          {draft.replacesApproved && (
            <Callout type="warning" title="Replaces an approved lesson">
              Approving moves the current version to content/_drafts/_replaced/.
            </Callout>
          )}
        </div>
      </header>

      {draft.issues.length > 0 && (
        <Callout type="danger" title={`${draft.issues.length} validation problem(s)`}>
          <ul className={styles.issues}>
            {draft.issues.map((i, n) => (
              <li key={n}>
                <code>{i.file}</code>: {i.message}
              </li>
            ))}
          </ul>
        </Callout>
      )}

      <Tabs
        label="Draft"
        items={[
          { value: 'preview', label: 'Preview', content: preview },
          {
            value: 'files',
            label: 'Edit files',
            content: <FilesEditor key={draft.id} draft={draft} onSaved={onSaved} />,
          },
        ]}
      />

      <section className={styles.approve} aria-label="Approve">
        <h2 className={styles.sectionTitle}>Checks</h2>
        <div className={styles.row}>
          <Button size="sm" disabled={!draft.lesson || checking} onClick={() => void runCheck()}>
            {checking ? 'Compiling and running…' : 'Run code checks'}
          </Button>
          {check && (
            <span className={check.ok ? styles.good : styles.bad}>
              {check.ok ? 'All code checks pass' : 'Some checks fail'}
            </span>
          )}
        </div>
        {check && (
          <ul className={styles.results}>
            {check.results.map((r) => (
              <li key={r.item}>
                <span className={r.ok ? styles.good : styles.bad}>{r.ok ? '✓' : '✗'}</span> <code>{r.item}</code>:{' '}
                {r.message}
                {r.details && <pre className={styles.details}>{r.details}</pre>}
              </li>
            ))}
            {check.results.length === 0 && <li className={styles.muted}>No code to check in this lesson.</li>}
          </ul>
        )}

        <h2 className={styles.sectionTitle}>Review</h2>
        <Checklist items={items} checked={checked} onChange={setChecked} />
        <div className={styles.row}>
          <Button variant="primary" disabled={!canApprove || busy} onClick={() => void approve()}>
            Approve and move to content/
          </Button>
          <Modal
            title={`Discard ${draft.title}?`}
            description="The draft moves to content/_drafts/_discarded/ so you can still recover it."
            trigger={<Button variant="ghost">Discard draft</Button>}
            footer={
              <>
                <ModalClose asChild>
                  <Button>Cancel</Button>
                </ModalClose>
                <ModalClose asChild>
                  <Button variant="danger" onClick={() => void discard()}>
                    Discard
                  </Button>
                </ModalClose>
              </>
            }
          />
        </div>
        {!canApprove && (
          <p className={styles.muted}>
            To approve: no validation problems, code checks run and passing (re-run after edits), and every box ticked.
          </p>
        )}
      </section>
    </div>
  );
}

/** Dev-only: preview, edit and approve generated lesson drafts (content/_drafts/). */
export default function ContentReview() {
  const [drafts, setDrafts] = useState<ReviewDraftSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const refresh = useCallback(() => {
    reviewApi.list().then(
      (list) => {
        setDrafts(list);
        setError(null);
        setSelected((s) => (s && list.some((d) => d.id === s) ? s : (list[0]?.id ?? null)));
      },
      (e: Error) => setError(e.message),
    );
  }, []);
  useEffect(refresh, [refresh]);

  if (!import.meta.env.DEV || error)
    return (
      <div className={styles.page}>
        <h1>Content review</h1>
        <Callout type="info" title="Review mode runs in the dev server">
          Start it with <code>npm run dev</code> and open /dev/review there.{error ? ` (${error})` : ''}
        </Callout>
      </div>
    );

  return (
    <div className={styles.layout}>
      <nav className={styles.list} aria-label="Drafts">
        <div className={styles.sectionTitle}>Drafts</div>
        {drafts === null && <p className={styles.muted}>Loading…</p>}
        {drafts?.length === 0 && (
          <p className={styles.muted}>
            No drafts. Generate some with <code>npm run generate -- &lt;lesson-id&gt;</code>.
          </p>
        )}
        {drafts?.map((d) => (
          <button
            key={d.id}
            type="button"
            className={styles.draftButton}
            aria-current={d.id === selected}
            onClick={() => setSelected(d.id)}
          >
            <span>{d.title}</span>
            <span className={d.issueCount ? styles.bad : styles.good}>
              {d.issueCount ? `${d.issueCount} problem(s)` : 'valid'}
            </span>
          </button>
        ))}
      </nav>
      <div className={styles.page}>
        {selected ? <DraftView key={selected} id={selected} onChanged={refresh} /> : null}
      </div>
    </div>
  );
}
