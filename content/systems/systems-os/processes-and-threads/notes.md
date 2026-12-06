---
id: processes-and-threads
version: 1
---

# Processes and threads

Every program you run lives inside a **process**, and every process does its work on one or more **threads**. Interviewers
ask about the difference constantly, because it explains why some designs are cheap and others crash together, and it is
the foundation for everything about concurrency.

## Process vs thread

|                   | Process                                           | Thread                                        |
| ----------------- | ------------------------------------------------- | --------------------------------------------- |
| Address space     | Its own; other processes can't see its memory     | Shared with every thread in the same process  |
| Owns              | Memory mappings, open files, sockets, permissions | Only a stack, registers and a program counter |
| Creation cost     | Higher (new address space, kernel bookkeeping)    | Lower                                         |
| Communication     | Pipes, sockets, shared memory set up explicitly   | Just read and write the same variables        |
| Failure isolation | A crash usually kills only that process           | A crash in one thread kills the whole process |

A thread is the unit the CPU **runs**; a process is the unit that **owns resources**. A process starts with one thread
and may create more.

## User mode, kernel mode and system calls

Ordinary code runs in **user mode**, where it can't touch hardware or other processes' memory. To open a file, send a packet
or create a thread it makes a **system call**: a controlled jump into the **kernel**, which checks permissions, does the
work in kernel mode and returns. System calls cost far more than a function call (hundreds of nanoseconds or more), which is
why buffering and batching matter.

## Process states and scheduling

A thread is in one of three main states:

- **Running** on a CPU core;
- **Ready**: able to run, waiting for a core;
- **Blocked**: waiting for something (disk, network, a lock, a timer).

The **scheduler** gives each ready thread a **time slice** (a few milliseconds). When the slice ends, or a higher-priority
thread wakes, it **preempts** the running thread and switches to another. A thread that blocks on I/O gives up the core
immediately, so other threads use it while the disk or network works.

## Context switches

Switching from one thread to another saves the registers and program counter of the old one and loads the new one's. Between
threads of the **same** process that's all: the address space stays. Switching between **processes** also swaps the memory
mappings, which flushes or invalidates translation caches (the TLB) and makes caches colder. So thread switches are cheaper,
though neither is free: thousands of switches per second per core are fine; millions are not.

## fork and exec

On Unix, `fork()` creates a child process that is a copy of the parent: same code, same memory contents (shared
**copy-on-write**, so pages are copied only when one side writes), same open files. `fork` returns twice: 0 in the child and
the child's id in the parent. A shell then calls `exec()` in the child to replace its program with a new one.

## Why use threads at all?

- **Overlap waiting**: while one thread waits on the network, another computes.
- **Use several cores**: a CPU-heavy task split across threads can finish several times faster.
- **Responsiveness**: a UI thread stays responsive while a worker does heavy work.

The price is shared memory: threads can interfere with each other (race conditions), which the concurrency unit covers.

> [!question]- A web server handles each request in a separate process instead of a thread. One advantage and one cost?
> Advantage: a crash or memory corruption in one request can't take down the others. Cost: processes are heavier to create
> and switch, and sharing data (like a cache) between them needs explicit mechanisms.

## Key takeaways

- A process owns an address space and resources; threads inside it share them and each has its own stack and registers.
- System calls cross from user mode into the kernel and are relatively expensive.
- Threads are running, ready or blocked; the scheduler preempts at the end of time slices.
- Thread switches within a process are cheaper than process switches, which also change memory mappings.
- fork copies a process (copy-on-write) and returns twice; exec replaces the program.
- Threads buy overlap, parallelism and responsiveness at the price of shared-state bugs.
