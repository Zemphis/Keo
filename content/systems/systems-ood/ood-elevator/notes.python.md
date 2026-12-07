---
id: ood-elevator
version: 1
---

# Walkthrough: an elevator system

"Design an elevator system" tests whether you can model state that changes over time and keep a scheduling policy separate from
the mechanics. Here is a walkthrough following the OOD process.

## 1. Scope

- A building with `F` floors and `E` elevator cars.
- **Hall calls**: a person on a floor presses up or down.
- **Car calls**: a passenger inside a car presses a destination floor.
- Each car moves, stops, opens and closes its doors.
- A controller decides which car answers each hall call.
- Out of scope at first: weight limits, maintenance mode, fire service (but we'll say how to extend).

## 2. Core objects

| Class                   | Responsibility                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `Request`               | A floor and, for hall calls, a direction                                                    |
| `Elevator`              | Its own state (floor, direction, door) and the stops it must make; moves one step at a time |
| `Scheduler` (interface) | Chooses a car for a hall call                                                               |
| `Controller`            | Receives requests, asks the scheduler, assigns stops to cars, drives the simulation clock   |
| Enums                   | `Direction { Up, Down, Idle }`, `Door { Open, Closed }`                                     |

## 3. Elevator state and behaviour

Each car keeps its stops in two ordered sets: floors above it to serve while going up, and floors below to serve while going down.
This is the classic **sweep** behaviour: keep going in one direction while there are stops ahead, then reverse.

```python
from enum import Enum

class Direction(Enum):
    UP = 1
    DOWN = 2
    IDLE = 3

class Door(Enum):
    OPEN = 1
    CLOSED = 2

class Elevator:
    def __init__(self, id: int, floor: int = 0) -> None:
        self._id, self._floor = id, floor
        self._dir = Direction.IDLE
        self._door = Door.CLOSED
        self._up_stops: list[int] = []     # kept sorted with bisect.insort
        self._down_stops: list[int] = []

    def add_stop(self, floor: int) -> None: ...          # from a car call or an assignment
    def step(self) -> None: ...                          # advance one tick: move a floor, or open/close doors
    def floor(self) -> int: ...
    def direction(self) -> Direction: ...
    def idle(self) -> bool: ...
    def distance_to(self, floor: int, dir: Direction) -> int: ...   # used by schedulers
```

`step()` logic, in words:

- if the door is open, close it;
- else if the current floor is a stop, remove it and open the door;
- else if moving up and stops remain above, go up one floor (similarly down);
- else switch direction if stops remain the other way, or become idle.

## 4. Scheduling as a strategy

The policy for choosing a car varies (fewest waiting time, energy saving, peak-hour modes), so it's an interface:

```python
from abc import ABC, abstractmethod
from dataclasses import dataclass

@dataclass
class Request:
    floor: int
    dir: Direction

class Scheduler(ABC):
    @abstractmethod
    def pick(self, cars: list[Elevator], r: Request) -> int: ...

class NearestCarScheduler(Scheduler):
    def pick(self, cars: list[Elevator], r: Request) -> int: ...
    # prefers an idle car or one already moving toward the floor in the requested direction, by distance_to
```

## 5. The controller

```python
class Controller:
    def __init__(self, floors: int, cars: int, scheduler: Scheduler) -> None:
        self._cars = [Elevator(i) for i in range(cars)]
        self._scheduler = scheduler

    def hall_call(self, floor: int, dir: Direction) -> None: ...   # scheduler picks a car; that car gets a stop
    def car_call(self, car: int, floor: int) -> None: ...          # stop added to that car directly
    def tick(self) -> None: ...                                    # every car steps once
    def set_scheduler(self, s: Scheduler) -> None: ...             # switch modes at run time
```

## 6. Walking a use case

A person on floor 7 presses Down. `Controller::hallCall(7, Down)` asks the scheduler, which finds car 2 idle at floor 3 (car 1 is
going up away from 7). Car 2 gets stop 7. Ticks move it 3 → 7, it opens its doors, the passenger presses 0, `carCall(2, 0)` adds a
down stop, and the car sweeps down.

## 7. Extensions

- **Priority modes** (fire service, VIP): a new `Scheduler` that sends all cars to the ground floor, or a mode that ignores hall
  calls; the controller swaps schedulers.
- **Capacity**: track a load per car; the scheduler skips full cars for hall calls.
- **Maintenance**: a car state `OutOfService` that the scheduler ignores.
- **Concurrency**: in a real system, buttons arrive from many threads; the controller serialises requests through a queue or a
  lock.

> [!question]- Why is the scheduling algorithm an interface rather than code inside Controller?
> Policies change (rush hour, energy saving, emergencies); a strategy lets you add or swap them without editing the controller.

## Key takeaways

- Separate mechanics (Elevator state and step) from policy (Scheduler) and coordination (Controller).
- Model state with enums: direction and door; keep stops in up and down sets for sweep behaviour.
- Hall calls go through the scheduler; car calls go straight to the car.
- Extend with new schedulers and states rather than editing existing classes.
