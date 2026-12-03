import type { Blockquote, Paragraph } from 'mdast';
import { describe, expect, it } from 'vitest';
import { extractCallout } from './remarkCallouts';

function quote(firstText: string, ...rest: Paragraph['children']): Blockquote {
  return {
    type: 'blockquote',
    children: [{ type: 'paragraph', children: [{ type: 'text', value: firstText }, ...rest] }],
  };
}

describe('extractCallout', () => {
  it('reads the type and strips the marker', () => {
    const node = quote('[!tip]\nBody text');
    expect(extractCallout(node)).toEqual({ type: 'tip', fold: undefined, title: undefined });
    expect(node.children[0]).toEqual({ type: 'paragraph', children: [{ type: 'text', value: 'Body text' }] });
  });

  it('reads a custom title and lowercases the type', () => {
    const node = quote('[!WARNING] Integer overflow\nBody');
    expect(extractCallout(node)).toMatchObject({ type: 'warning', title: 'Integer overflow' });
  });

  it('reads fold markers', () => {
    expect(extractCallout(quote('[!faq]- Why?\nBecause.'))).toMatchObject({ fold: 'closed', title: 'Why?' });
    expect(extractCallout(quote('[!note]+\nOpen'))).toMatchObject({ fold: 'open', title: undefined });
  });

  it('drops the first paragraph when it held only the marker', () => {
    const node: Blockquote = {
      type: 'blockquote',
      children: [
        { type: 'paragraph', children: [{ type: 'text', value: '[!info] Title' }] },
        { type: 'paragraph', children: [{ type: 'text', value: 'Second' }] },
      ],
    };
    extractCallout(node);
    expect(node.children).toHaveLength(1);
  });

  it('leaves ordinary blockquotes alone', () => {
    const node = quote('Just a quote [!tip]');
    expect(extractCallout(node)).toBeNull();
    expect((node.children[0] as Paragraph).children[0]).toEqual({ type: 'text', value: 'Just a quote [!tip]' });
  });
});
