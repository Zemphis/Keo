import { describe, expect, it } from 'vitest';
import { createOutputBatcher, FLUSH_MS, MAX_BUFFER } from './outputBatcher';

function setup(flushMarker?: string) {
  let t = 0;
  const posts: [string, string][] = [];
  const batcher = createOutputBatcher((s, text) => posts.push([s, text]), { flushMarker, now: () => t });
  return { batcher, posts, advance: (ms: number) => (t += ms) };
}

describe('output batcher', () => {
  it('holds quick writes together and sends them on flush', () => {
    const { batcher, posts } = setup();
    for (let i = 0; i < 1000; i++) batcher.write('stdout', 'x\n');
    expect(posts).toEqual([]);
    batcher.flush();
    expect(posts).toEqual([['stdout', 'x\n'.repeat(1000)]]);
  });

  it('sends once FLUSH_MS has passed since the last send', () => {
    const { batcher, posts, advance } = setup();
    batcher.write('stdout', 'a');
    advance(FLUSH_MS);
    batcher.write('stdout', 'b');
    expect(posts).toEqual([['stdout', 'ab']]);
  });

  it('sends when the buffer is full', () => {
    const { batcher, posts } = setup();
    batcher.write('stdout', 'y'.repeat(MAX_BUFFER));
    expect(posts).toHaveLength(1);
  });

  it('sends the step marker at once, even split across writes', () => {
    const { batcher, posts } = setup('@@KEO_TEST@@');
    batcher.write('stdout', 'result\n@@KEO_');
    expect(posts).toEqual([]);
    batcher.write('stdout', 'TEST@@ 2\n');
    expect(posts).toEqual([['stdout', 'result\n@@KEO_TEST@@ 2\n']]);
  });

  it('keeps stdout and stderr in order', () => {
    const { batcher, posts } = setup();
    batcher.write('stdout', 'out1');
    batcher.write('stderr', 'err');
    batcher.write('stdout', 'out2');
    batcher.flush();
    expect(posts).toEqual([
      ['stdout', 'out1'],
      ['stderr', 'err'],
      ['stdout', 'out2'],
    ]);
  });
});
