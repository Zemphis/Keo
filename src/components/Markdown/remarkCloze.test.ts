import type { Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import { remarkCloze } from './remarkCloze';

const para = (...children: Root['children'][number] extends never ? never : unknown[]): Root =>
  ({ type: 'root', children: [{ type: 'paragraph', children }] }) as Root;

function texts(tree: Root): string[] {
  const out: string[] = [];
  const walk = (n: {
    type: string;
    value?: string;
    children?: unknown[];
    data?: { hProperties?: Record<string, string> };
  }) => {
    if (n.data?.hProperties?.['data-cloze']) out.push(`<${n.data.hProperties['data-cloze']}>`);
    if (n.type === 'text') out.push(n.value!);
    n.children?.forEach((c) => walk(c as typeof n));
  };
  walk(tree as never);
  return out;
}

describe('remarkCloze', () => {
  it('hides every deletion', () => {
    const tree = para({ type: 'text', value: 'a {{b}} c {{d}}' });
    remarkCloze('hide')()(tree);
    expect(texts(tree)).toEqual(['a ', '<hidden>', '[…]', ' c ', '<hidden>', '[…]']);
  });

  it('shows the answers, also inside other formatting', () => {
    const tree = para({ type: 'strong', children: [{ type: 'text', value: '{{x}} y' }] });
    remarkCloze('show')()(tree);
    expect(texts(tree)).toEqual(['<shown>', 'x', ' y']);
  });

  it('leaves code alone', () => {
    const tree = para({ type: 'inlineCode', value: '{{x}}' });
    remarkCloze('hide')()(tree);
    expect(texts(tree)).toEqual([]);
  });
});
