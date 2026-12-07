import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, IconButton } from '../../components/Button/Button';
import { Callout } from '../../components/Callout/Callout';
import { KnockedOverCat, PawPrint, SleepingCat, Whiskers } from '../../components/Cat/Cat';
import { Icon } from '../../components/Icon/Icon';
import { MarkdownNote } from '../../components/Markdown';
import { Modal, ModalClose } from '../../components/Modal/Modal';
import { ProgressRing } from '../../components/ProgressRing/ProgressRing';
import { Tabs } from '../../components/Tabs/Tabs';
import { useToast } from '../../components/Toast/toast';
import { Tooltip } from '../../components/Tooltip/Tooltip';
import { useTheme } from '../../theme/theme';
import styles from './UiGallery.module.css';

const SAMPLE_NOTE = String.raw`## Markdown sample

Inline \`code\`, **bold**, *italic*, ~~strike~~ and a [link](https://example.com). Math: $O(n \log n)$.

$$
T(n) = 2T\left(\frac{n}{2}\right) + O(n)
$$

> A plain blockquote.

> [!example] Callout from Markdown
> Written as \`> [!example]\` in the note.
`.replaceAll('\\`', '`');

const SWATCHES = [
  '--bg',
  '--bg-alt',
  '--bg-raised',
  '--border',
  '--text',
  '--text-muted',
  '--accent',
  '--accent-2',
  '--danger',
  '--warning',
  '--info',
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

/** Every component and state, for checking both themes by eye and in Playwright. */
export default function UiGallery() {
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const [ring, setRing] = useState(0.6);

  return (
    <div className={styles.gallery}>
      <header className={styles.header}>
        <h1>UI gallery</h1>
        <Button onClick={toggleTheme} icon={<Icon name={theme === 'dark' ? 'sun' : 'moon'} />}>
          {theme === 'dark' ? 'Light' : 'Dark'} theme
        </Button>
      </header>

      <Section title="Colors">
        <div className={styles.swatches}>
          {SWATCHES.map((v) => (
            <div key={v} className={styles.swatch}>
              <span className={styles.chip} style={{ background: `var(${v})` }} />
              <code>{v}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <p style={{ fontSize: 'var(--text-2xl)', fontWeight: 600, margin: 0 }}>Heading 28</p>
        <p style={{ fontSize: 'var(--text-xl)', fontWeight: 600, margin: 0 }}>Heading 22</p>
        <p style={{ margin: 0 }}>Body text in Inter, 15px.</p>
        <p style={{ margin: 0, color: 'var(--text-muted)' }}>Muted text.</p>
        <code style={{ fontSize: 'var(--text-sm)' }}>JetBrains Mono: for (int i = 0; i &lt; n; ++i)</code>
      </Section>

      <Section title="Buttons">
        <div className={styles.row}>
          <Button variant="primary">Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
          <Button size="sm" icon={<Icon name="check" size={14} />}>
            Small
          </Button>
          <IconButton label="Settings">
            <Icon name="settings" />
          </IconButton>
          <IconButton label="Active" active>
            <Icon name="flame" />
          </IconButton>
        </div>
      </Section>

      <Section title="Tabs">
        <Tabs
          label="Example tabs"
          items={[
            { value: 'learn', label: 'Learn', content: <p>Concept notes go here.</p> },
            { value: 'drill', label: 'Drill', content: <p>Quick drills go here.</p> },
            { value: 'code', label: 'Code', content: <p>The coding problem goes here.</p> },
          ]}
        />
      </Section>

      <Section title="Callouts">
        <Callout type="note">A note callout.</Callout>
        <Callout type="tip" title="Custom title">
          Tips use the orange accent.
        </Callout>
        <Callout type="success">Success uses teal.</Callout>
        <Callout type="warning">Careful with integer overflow.</Callout>
        <Callout type="danger">This aborts the program.</Callout>
        <Callout type="question" fold="closed" title="Foldable (starts closed)">
          Hidden until opened.
        </Callout>
      </Section>

      <Section title="Progress ring">
        <div className={styles.row}>
          <ProgressRing value={ring} label="Example progress" size={56} stroke={5}>
            {Math.round(ring * 100)}%
          </ProgressRing>
          <ProgressRing value={ring} label="Example progress, teal" tone="teal" />
          <ProgressRing value={1} label="Complete" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={ring}
            onChange={(e) => setRing(Number(e.target.value))}
            aria-label="Progress value"
          />
        </div>
      </Section>

      <Section title="Cat touches">
        <div className={styles.row}>
          <SleepingCat />
          <PawPrint size={48} />
          <PawPrint size={24} />
          <Whiskers size={48} />
          <KnockedOverCat />
        </div>
      </Section>

      <Section title="Overlays">
        <div className={styles.row}>
          <Modal
            title="Delete progress?"
            description="This removes your local progress. It cannot be undone."
            trigger={<Button>Open modal</Button>}
            footer={
              <>
                <ModalClose asChild>
                  <Button variant="ghost">Cancel</Button>
                </ModalClose>
                <ModalClose asChild>
                  <Button variant="danger">Delete</Button>
                </ModalClose>
              </>
            }
          />
          <Button onClick={() => toast({ title: 'Saved', description: 'Your progress is saved.', tone: 'success' })}>
            Success toast
          </Button>
          <Button onClick={() => toast({ title: 'Offline', description: 'Changes will sync later.', tone: 'warning' })}>
            Warning toast
          </Button>
          <Tooltip content="Tooltips use Radix">
            <Button variant="ghost">Hover me</Button>
          </Tooltip>
        </div>
      </Section>

      <Section title="Markdown">
        <MarkdownNote source={SAMPLE_NOTE} />
      </Section>
    </div>
  );
}
