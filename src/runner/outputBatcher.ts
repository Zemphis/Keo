// Batches a running program's output before posting it from the worker to the page.
//
// Programs run synchronously in the worker, so output can only be sent from inside write calls, and no timer can
// fire mid-run. Posting every write meant a program printing in a loop sent tens of thousands of messages; WebKit
// (the macOS engine) works through those slowly enough that the time limit fired before the worker's "output limit"
// reply arrived. Instead, a write is held until FLUSH_MS has passed since the last post or MAX_BUFFER bytes have
// built up, and the step marker (which resets the page's per-test timer) is always sent at once.
export const FLUSH_MS = 50;
export const MAX_BUFFER = 64 * 1024;

type Stream = 'stdout' | 'stderr';

export function createOutputBatcher(
  post: (stream: Stream, text: string) => void,
  { flushMarker, now = () => performance.now() }: { flushMarker?: string; now?: () => number } = {},
) {
  let pending: { stream: Stream; text: string } | null = null;
  let last = now();

  const flush = () => {
    if (pending?.text) post(pending.stream, pending.text);
    pending = null;
    last = now();
  };

  return {
    write(stream: Stream, text: string) {
      if (!text) return;
      // Keep stdout and stderr in the order they were written.
      if (pending && pending.stream !== stream) flush();
      pending ??= { stream, text: '' };
      pending.text += text;
      const marker = flushMarker && stream === 'stdout' && pending.text.includes(flushMarker);
      if (marker || pending.text.length >= MAX_BUFFER || now() - last >= FLUSH_MS) flush();
    },
    /** Sends anything held back. Call before posting the exit message. */
    flush,
  };
}
