import type { Blockquote, Paragraph, Root, RootContent, Text } from 'mdast';

/** `[!type]`, then optional fold marker `+`/`-`, then optional title up to the end of the line. */
const MARKER = /^\[!([\w-]+)\]([+-]?)[ \t]*([^\n]*)(?:\n|$)/;

export interface CalloutData {
  type: string;
  fold?: 'open' | 'closed';
  title?: string;
}

/**
 * Reads an Obsidian callout marker from a blockquote, removing it from the tree.
 * Returns null when the blockquote is an ordinary quote.
 */
export function extractCallout(node: Blockquote): CalloutData | null {
  const first = node.children[0];
  if (first?.type !== 'paragraph') return null;
  const lead = first.children[0];
  if (lead?.type !== 'text') return null;
  const m = MARKER.exec(lead.value);
  if (!m) return null;

  const [whole, type, foldMark, rawTitle] = m;
  const title = rawTitle.trim();
  lead.value = lead.value.slice(whole.length);
  stripEmptyLead(first);
  if (first.children.length === 0) node.children.shift();

  return {
    type: type.toLowerCase(),
    fold: foldMark === '+' ? 'open' : foldMark === '-' ? 'closed' : undefined,
    title: title || undefined,
  };
}

/** Drop the leftover empty text (and a line break after it) at the start of the paragraph. */
function stripEmptyLead(p: Paragraph) {
  const lead = p.children[0] as Text | undefined;
  if (lead?.type === 'text' && lead.value === '') {
    p.children.shift();
    if (p.children[0]?.type === 'break') p.children.shift();
  }
}

function walk(nodes: RootContent[]) {
  for (const node of nodes) {
    if (node.type === 'blockquote') {
      const callout = extractCallout(node);
      if (callout) {
        // Rendered as <aside data-callout=…>; MarkdownNote maps that to <Callout>.
        node.data = {
          ...node.data,
          hName: 'aside',
          hProperties: {
            dataCallout: callout.type,
            ...(callout.fold && { dataFold: callout.fold }),
            ...(callout.title && { dataTitle: callout.title }),
          },
        };
      }
    }
    if ('children' in node) walk(node.children as RootContent[]);
  }
}

/** Remark plugin: turns `> [!tip] Title` blockquotes into callouts, as in Obsidian. */
export function remarkCallouts() {
  return (tree: Root) => walk(tree.children);
}
