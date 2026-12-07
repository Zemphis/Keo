---
id: ood-interviews
version: 1
---

# Object-oriented design interviews

"Design the classes for a parking lot", "a library", "a vending machine": object-oriented design (OOD) interviews ask for a class
model rather than a distributed system. The interviewer wants to see you turn a vague description into a small set of objects
with clear responsibilities, sensible relationships and room to grow, while talking through your choices.

## A process that works

1. **Clarify scope.** Who uses it, and what are the main use cases? Agree on 3 to 5 core actions and what's out of scope.
2. **Identify the core objects.** Nouns in the use cases are candidates; keep the ones with their own data or behaviour.
3. **Define relationships.** Has-a (composition), is-a (inheritance), uses (a parameter or dependency), and the multiplicities
   (one-to-many).
4. **Assign responsibilities.** For each key action, decide which object owns it. Put behaviour next to the data it needs.
5. **Sketch the interfaces.** Key classes with their main methods and signatures, not every getter.
6. **Walk through a use case** end to end with your objects, and fix what doesn't fit.
7. **Refine and extend.** Apply patterns where the problem calls for them; discuss how a new requirement would be added.

## A short example: a tool-lending library

> A neighbourhood lends tools. Members borrow up to 3 tools for up to 7 days; late returns incur a daily fee. Staff add tools and
> see what's overdue.

**Use cases**: borrow, return, list overdue, add tool.

**Objects**: `Member`, `Tool`, `Loan`, `Library` (the coordinator), `FeePolicy`.

**Relationships**: a `Library` has many `Tool`s and `Member`s; a `Loan` links one `Member` and one `Tool` with dates; a `Member`
has up to 3 active `Loan`s.

```python
class Tool:
    def id(self) -> int: ...
    def available(self) -> bool: ...

class Loan:
    def __init__(self, member_id: int, tool_id: int, start: date, due: date) -> None: ...
    def overdue(self, today: date) -> bool: ...
    def close(self, returned: date) -> None: ...

class FeePolicy(ABC):                    # a strategy: easy to change pricing later
    @abstractmethod
    def late_fee(self, loan: Loan, returned: date) -> int: ...

class Library:
    def borrow(self, member_id: int, tool_id: int, today: date) -> bool: ...   # enforces the 3-tool limit and availability
    def give_back(self, tool_id: int, today: date) -> int: ...                 # closes the loan, returns the fee
    def overdue(self, today: date) -> list[Loan]: ...
```

Choices worth saying aloud: the 3-loan limit is checked in `Library::borrow`, which sees all loans; the fee rule is a `FeePolicy`
strategy, so a holiday amnesty is a new class rather than an edit; `Loan` is its own object because it carries data (dates, fee)
about the relationship.

## Keep it small and extensible

- Model what the use cases need, then show how you'd extend: "adding reservations would introduce a `Reservation` linked to a
  `Tool` and `Member`; `borrow` would check it first."
- Use enums for fixed sets of states; use interfaces where variation is expected.
- Prefer composition; reach for inheritance only for genuine is-a with shared behaviour.

## Talking through trade-offs

- Where should a rule live, and why? (In the object that has the data to check it.)
- What's an interface and what's concrete? (Interfaces where change is likely: payment, pricing, notification.)
- What happens with concurrency? (Two people borrowing the last unit: check availability and create the loan atomically.)

## Common mistakes

- **God class**: one `System` class doing everything; split responsibilities.
- **Deep inheritance**: `ElectricPowerDrill : PowerDrill : Drill : Tool`; usually a `Tool` with a category or attributes is enough.
- **Exposing internals**: public data members or getters for everything, so rules are enforced by callers instead of the object.
- **Anaemic objects**: classes that are only data, with all logic in a separate manager.
- **Diving into code** before agreeing on the use cases.

> [!question]- Where should the rule "a member may hold at most 3 tools" be enforced, and why?
> In the place that sees the member's active loans when lending: Library::borrow (or Member, if it tracks its own loans), so no
> caller can bypass it.

## Key takeaways

- Clarify use cases, find objects, define relationships, assign responsibilities, sketch interfaces, walk a use case, extend.
- Put behaviour with the data it needs; make relationships with their own data (loans, bookings) into objects.
- Use interfaces (strategies) where variation is expected; keep the rest concrete and small.
- Avoid god classes, deep hierarchies, exposed internals and anaemic data classes.
