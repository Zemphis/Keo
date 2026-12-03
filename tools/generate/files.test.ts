import { describe, expect, it } from 'vitest';
import { parseFileBlocks } from './files.ts';

describe('parseFileBlocks', () => {
  it('reads known lesson files and rejects anything else', () => {
    const reply = `Here you go.
<file path="notes.md">
---
id: x
---
# X
</file>
<file path="problem/tests.yaml">
- { args: [1], expected: 2 }</file>
<file path="../../package.json">
{}
</file>`;
    const { files, rejected } = parseFileBlocks(reply);
    expect([...files.keys()]).toEqual(['notes.md', 'problem/tests.yaml']);
    expect(files.get('notes.md')).toBe('---\nid: x\n---\n# X\n');
    expect(files.get('problem/tests.yaml')).toBe('- { args: [1], expected: 2 }\n');
    expect(rejected).toEqual(['../../package.json']);
  });
});
