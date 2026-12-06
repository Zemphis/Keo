---
id: cpp-variables-types
version: 1
---

# Variables, types and arithmetic

Every coding problem in Keo is solved in C++. This unit covers just enough of the language to read and write those solutions
comfortably. If you already write C++ every day, skim the drills and move on.

## A first program

```cpp
#include <iostream>     // brings in std::cin and std::cout

int main() {
    int apples = 7;
    std::cout << "I have " << apples << " apples\n";
    return 0;            // 0 means "finished normally"
}
```

- Every program starts running at `main`.
- `#include` makes a library available; `<iostream>` provides input and output.
- `std::cout << ...` prints; `"\n"` ends the line. `std::cin >> x` reads a value into `x`.
- Statements end with `;`, and `{ }` group statements into blocks.

In Keo's problems you write a **function** instead of `main`: the harness calls it with the test input and checks what it
returns.

## Variables and basic types

A variable has a **type**, a **name** and a **value**. The type decides what it can hold and how much memory it uses.

| Type          | Holds                                                        | Example                     |
| ------------- | ------------------------------------------------------------ | --------------------------- |
| `int`         | Whole numbers, about ±2.1 × 10^9                             | `int count = 0;`            |
| `long long`   | Whole numbers, about ±9.2 × 10^18                            | `long long total = 0;`      |
| `double`      | Numbers with a fractional part (about 15 significant digits) | `double ratio = 0.75;`      |
| `bool`        | `true` or `false`                                            | `bool done = false;`        |
| `char`        | One character (a small integer underneath)                   | `char grade = 'B';`         |
| `std::string` | Text (needs `#include <string>`)                             | `std::string name = "Ana";` |

Always give a variable a value when you create it. An uninitialised local `int` holds garbage, and reading it is undefined
behaviour.

`const` marks a value that never changes: `const int DAYS = 7;`. The compiler then refuses any assignment to it.

## Arithmetic

`+`, `-`, `*` work as you expect. Division needs care:

- **Integer division truncates** toward zero: `7 / 2` is `3`, and `-7 / 2` is `-3`.
- `%` gives the **remainder**: `7 % 2` is `1`. It's how you test evenness (`x % 2 == 0`) and take the last digit (`x % 10`).
- If **either** operand is a `double`, the division is real: `7 / 2.0` is `3.5`.
- To divide two ints as real numbers, convert one first: `static_cast<double>(a) / b`.

Shorthands: `x += 5` means `x = x + 5`; `x++` adds one.

## Conversions

C++ converts between number types automatically in many places:

- `int` to `double` is safe: `double d = 3;` gives `3.0`.
- `double` to `int` **drops the fractional part**: `int n = 3.9;` gives `3`.
- `char` to `int` gives the character's code: `'a'` is 97, and `'7' - '0'` is the digit value 7.

## Overflow

An `int` can't go past about 2.1 billion. Going past it is **overflow**: for signed integers it's undefined behaviour, and in
practice the value usually wraps around to a large negative number.

```cpp
int a = 50000, b = 50000;
int bad = a * b;                     // 2.5 × 10^9 doesn't fit in int: overflow
long long good = 1LL * a * b;        // 2500000000: the multiplication happens in long long
```

Note that `long long good = a * b;` still overflows: `a * b` is computed as `int` **before** being stored. Make one operand
`long long` first (`1LL * a`, or declare `a` as `long long`).

Rule of thumb for problems: if values can exceed about 2 × 10^9 (sums of many large numbers, products, counts of pairs), use
`long long`.

> [!question]- What is 17 / 5 and 17 % 5 in C++?
> 3 and 2: integer division drops the fraction, and the remainder is what's left over.

## Key takeaways

- Programs start at main; #include brings in libraries; std::cout prints.
- Choose the type for the range you need: int up to about 2.1 × 10^9, long long beyond.
- Integer division truncates; % is the remainder; make one operand double for real division.
- double to int drops the fraction; chars are small integers ('7' - '0' is 7).
- Overflow happens before assignment, so widen an operand (1LL * a * b).
