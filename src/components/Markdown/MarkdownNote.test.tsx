// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import MarkdownNote from './MarkdownNote';

afterEach(cleanup);

function renderNote(source: string) {
  return render(
    <MemoryRouter>
      <MarkdownNote source={source} />
    </MemoryRouter>,
  );
}

describe('MarkdownNote', () => {
  it('renders callouts with their title and body', () => {
    const { container } = renderNote('> [!tip] Rule of thumb\n> Count the loops.');
    const callout = container.querySelector('[data-callout="tip"]');
    expect(callout).not.toBeNull();
    expect(callout!.textContent).toContain('Rule of thumb');
    expect(callout!.textContent).toContain('Count the loops.');
  });

  it('renders foldable callouts as details', () => {
    const { container } = renderNote('> [!question]- Hidden?\n> Yes.');
    const details = container.querySelector('details[data-callout="question"]') as HTMLDetailsElement;
    expect(details).not.toBeNull();
    expect(details.open).toBe(false);
  });

  it('renders math with KaTeX and GFM tables', () => {
    const { container } = renderNote('$O(n)$\n\n| a | b |\n| - | - |\n| 1 | 2 |');
    expect(container.querySelector('.katex')).not.toBeNull();
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('renders fenced code as a code block with its language', () => {
    const { container } = renderNote('```cpp\nint main() {}\n```');
    const block = container.querySelector('[data-lang="cpp"]');
    expect(block?.textContent).toContain('int main() {}');
  });
});
