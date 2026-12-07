---
id: io-and-files
version: 1
---

# I/O and file systems

Disks and networks are thousands to millions of times slower than memory. How a program waits for them, batches its work
and confirms that data is really saved shapes the design of every web server and database. This lesson covers the ideas
behind those designs.

## Files and file descriptors

To the program, a file is a **sequence of bytes** with a current position. Opening it returns a **file descriptor**: a small
integer that indexes the process's table of open files. The same interface covers files, pipes, terminals and network
sockets ("everything is a file" on Unix), which is why one I/O model can serve all of them.

## Buffering

Every `write` system call crosses into the kernel. Writing a file one byte at a time would make a million system calls for a
megabyte. **Buffering** collects small writes in memory and hands them to the kernel in large chunks:

- Python's file objects buffer inside the process (`print(..., flush=True)` or `f.flush()` forces a **flush**; without
  it, output goes out when the buffer fills, which is much faster in loops; writing one big `"\n".join(lines)` is
  faster still);
- the kernel buffers again in its **page cache** and writes to the device later.

Reading works the same way in reverse: one large read fills a buffer that serves many small reads.

## Blocking vs non-blocking I/O

A **blocking** call (`read` on a socket with no data yet) puts the thread to sleep until something arrives. Simple to write,
but serving 10,000 connections this way needs 10,000 threads, each with its own stack and scheduling cost.

A **non-blocking** call returns immediately with "nothing yet". On its own that leads to busy polling; combined with
**multiplexing** it scales:

- the program registers many descriptors with the kernel (`select`, `poll`, or the scalable `epoll` on Linux / `kqueue` on BSD);
- one call waits until **any** of them is ready and reports which;
- the program handles each ready descriptor briefly, then waits again.

That loop is an **event loop**, the core of Nginx, Node.js and Redis: one thread juggles thousands of mostly idle connections
because it only does work when data is ready.

| Model                           | Threads               | Good for                               | Weak at                          |
| ------------------------------- | --------------------- | -------------------------------------- | -------------------------------- |
| Thread per connection, blocking | One per connection    | Simple code, few connections           | Many idle connections            |
| Event loop, non-blocking        | One (or one per core) | Many connections, light work per event | CPU-heavy work blocks everything |
| Event loop + worker pool        | Few                   | Mix of both                            | More moving parts                |

## Durability: when is data on disk?

A successful `write` usually means "the kernel has it in memory", not "it's on the disk". A power cut can still lose it.
`fsync` forces the data to the device and waits, which is slow (milliseconds on many devices), so systems batch it:

- databases append changes to a **write-ahead log** and `fsync` it before acknowledging a commit, often grouping many commits
  into one `fsync` (**group commit**);
- data that can be rebuilt (caches, logs you can lose) skips `fsync` for speed.

## How this explains real systems

- Web servers: event loops for connections, buffering for responses, worker pools for heavy requests.
- Databases: buffered pages in memory, a sequential log made durable with `fsync`, random writes deferred and batched.
- Logging: buffered and flushed periodically, which is why the last lines before a crash are sometimes missing.

> [!question]- A program writes 1 million lines with print(line, flush=True) and is slow. What is the simplest fix?
> Drop flush=True, so the stream flushes when its buffer fills rather than after every line (or join the lines and write
> them once).

## Key takeaways

- A file descriptor is a handle to any byte stream: file, pipe or socket.
- Buffering turns many tiny writes into few large ones; flushing pushes them out.
- Event loops multiplex many non-blocking descriptors on one thread; blocking threads per connection don't scale as far.
- write isn't durable until fsync; databases log and group-commit to make durability affordable.
