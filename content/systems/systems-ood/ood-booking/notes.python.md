---
id: ood-booking
version: 1
---

# Walkthrough: a reservation system

"Design a seat reservation system" (for concerts, cinemas, trains) combines a clean class model with a real concurrency problem:
two people clicking the same seat at the same moment. This walkthrough covers the classes, temporary holds that expire, preventing
double booking, and pricing tiers.

## 1. Scope

- A **venue** has a fixed seat layout (sections, rows, seats).
- An **event** happens at a venue at a time; each seat has a status per event.
- A customer selects seats, which are **held** for a few minutes while they pay.
- Payment confirms a **booking**; an expired hold releases the seats.
- Seats belong to **pricing tiers** (front stalls, balcony).
- Out of scope: refunds, transfers (we'll mention how to extend).

## 2. Core objects

| Class            | Responsibility                                                     |
| ---------------- | ------------------------------------------------------------------ |
| `Venue`, `Seat`  | Physical layout; a seat has an id, section, row, number and a tier |
| `Event`          | A show at a venue; tracks each seat's state for this event         |
| `Hold`           | Seats temporarily reserved for a customer, with an expiry time     |
| `Booking`        | Confirmed seats for a customer, with the payment reference         |
| `PricingPolicy`  | Price for a seat at an event (tier, demand, discounts)             |
| `PaymentGateway` | Interface to the payment provider                                  |
| `BookingService` | Coordinates the use cases                                          |

The **seat state for an event** is its own concept: `Available`, `Held(holdId, expiresAt)` or `Booked(bookingId)`. The `Seat` (a
physical place) doesn't change between events; its status does.

## 3. Class sketch

```python
import threading
from dataclasses import dataclass
from enum import Enum

class SeatState(Enum):
    AVAILABLE = 1
    HELD = 2
    BOOKED = 3

@dataclass
class Seat:
    id: int
    section: str
    row: int
    number: int
    tier: int

@dataclass
class Status:
    state: SeatState
    owner_id: int
    expires: Time

class Event:
    def __init__(self) -> None:
        self._seats: dict[int, Status] = {}
        self._lock = threading.Lock()                 # guards _seats for this event

    def state(self, seat_id: int, now: Time) -> SeatState: ...   # an expired hold reads as AVAILABLE
    def try_hold(self, seat_ids: list[int], hold_id: int, expires: Time, now: Time) -> bool: ...   # all or nothing
    def confirm(self, hold_id: int, booking_id: int, now: Time) -> bool: ...   # only if the hold is still valid
    def release(self, hold_id: int) -> None: ...

class PricingPolicy(ABC):
    @abstractmethod
    def price(self, e: Event, s: Seat) -> int: ...

class BookingService:
    def hold(self, event_id: int, customer_id: int, seat_ids: list[int]) -> Hold | None: ...
    def pay(self, hold_id: int, details: PaymentDetails) -> Booking | None: ...
```

## 4. Holds that expire

- `tryHold` marks the seats `Held` with an expiry (say 8 minutes). It is **all or nothing**: if any requested seat isn't available,
  none are held.
- Expiry can be **lazy**: a seat whose hold has passed its expiry simply reads as available. A periodic cleanup job tidies up, but
  correctness never depends on it running on time.
- `confirm` checks the hold is still valid **at confirmation time**; payment that arrives late fails (and is refunded), rather than
  booking seats someone else now holds.

## 5. Preventing double booking

Two customers request seat 14 at the same moment. Options:

- **Locking** (pessimistic): `tryHold` locks the event's seat map (or, more finely, the requested seats, always in ascending seat
  id order to avoid deadlock), checks all seats, marks them, unlocks. Simple and correct in one process.
- **Database constraints**: in a real deployment, seat status lives in a database. Use a transaction with
  `SELECT ... FOR UPDATE` on the seat rows, or a conditional update: `UPDATE event_seats SET state = 'held', hold_id = ?, expires_at = ? WHERE event_id = ? AND seat_id IN (...) AND (state = 'available' OR expires_at < now)`, and check that the number of rows
  changed equals the number requested (otherwise roll back).
- **Optimistic versions**: each seat row has a version; updates succeed only if the version is unchanged. Good when contention is
  low; for a hot on-sale moment, the conditional update or a queue in front of the event works better.

## 6. Pricing tiers

`PricingPolicy` is a strategy: `TierPricing` looks up the seat's tier; `DynamicPricing` adjusts by demand; a `DiscountDecorator`
could wrap any policy to apply a promo code. The price is computed and **stored in the hold**, so it can't change while the customer
pays.

## 7. Extensions

- **Refunds and cancellations**: a `Booking` gains states (`Confirmed`, `Cancelled`), and cancelling releases seats.
- **Waitlists**: an observer on seat release notifies waiting customers.
- **Very hot events**: a virtual waiting room (a queue admitting customers at a controlled rate) protects the system.

> [!question]- Why make holds all-or-nothing?
> A customer wanting four seats together shouldn't end up holding two of them; partial holds also block seats others could use.

## Key takeaways

- Separate the physical Seat from its per-event state (Available, Held, Booked).
- Holds expire; check validity at confirmation time and treat expired holds as available lazily.
- Prevent double booking with locks (in a fixed order), conditional updates or row locks in the database, or optimistic versions.
- Pricing is a strategy (with decorators for discounts); store the price in the hold.
- Extend with booking states, observers for waitlists, and a waiting room for hot events.
