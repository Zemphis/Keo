import type { Parent, PhrasingContent, Root, Text } from 'mdast';

/** `{{hidden text}}` deletions in a cloze card. A deletion must sit inside one run of text (no `code` inside). */
const DELETION = /\{\{(.+?)\}\}/g;

export type ClozeMode = 'hide' | 'show';

/** A span the renderer styles via `[data-cloze]`: "[…]" while hidden, the answer once shown. */
function gap(answer: string, mode: ClozeMode): PhrasingContent {
  return {
    type: 'emphasis',
    data: { hName: 'span', hProperties: { 'data-cloze': mode === 'hide' ? 'hidden' : 'shown' } },
    children: [{ type: 'text', value: mode === 'hide' ? '[…]' : answer }],
  };
}

function splitText(node: Text, mode: ClozeMode): PhrasingContent[] | null {
  const matches = [...node.value.matchAll(DELETION)];
  if (!matches.length) return null;
  const out: PhrasingContent[] = [];
  let last = 0;
  for (const m of matches) {
    if (m.index > last) out.push({ type: 'text', value: node.value.slice(last, m.index) });
    out.push(gap(m[1], mode));
    last = m.index + m[0].length;
  }
  if (last < node.value.length) out.push({ type: 'text', value: node.value.slice(last) });
  return out;
}

function walk(parent: Parent, mode: ClozeMode) {
  for (let i = 0; i < parent.children.length; i++) {
    const child = parent.children[i];
    if (child.type === 'text') {
      const parts = splitText(child, mode);
      if (parts) {
        parent.children.splice(i, 1, ...(parts as typeof parent.children));
        i += parts.length - 1;
      }
    } else if ('children' in child) {
      walk(child as Parent, mode);
    }
  }
}

/** Remark plugin for cloze cards: hides or reveals every `{{deletion}}`. */
export function remarkCloze(mode: ClozeMode) {
  return () => (tree: Root) => walk(tree, mode);
}
