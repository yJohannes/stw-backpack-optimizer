from __future__ import annotations

from enum import Enum
from typing import Callable, Iterable, Mapping, TypeVar

from .domain import DEFAULT_SCHEMATICS, Material, Schematic, StackLimits, TrapVariant
from .inventory import inventory_slots, pooled_materials, recycled_materials
from .optimizer import CraftingPlan, optimize_crafting

E = TypeVar("E", bound=Enum)
InputFn = Callable[[str], str]
OutputFn = Callable[[str], None]


def pretty(e: Enum) -> str:
    return e.name.replace("_", " ").title()


def prompt_counts(options: Iterable[E], input_fn: InputFn = input,
                  output_fn: OutputFn = print) -> dict[E, int]:
    """Ask for a non-negative integer per option (blank = 0)."""
    counts: dict[E, int] = {}
    for option in options:
        while True:
            raw = input_fn(f"How many {pretty(option)}? [0]: ").strip()
            try:
                value = int(raw) if raw else 0
                if value < 0:
                    raise ValueError
            except ValueError:
                output_fn("  Please enter a non-negative integer.")
                continue
            counts[option] = value
            break
    return counts


def format_report(
    plan: CraftingPlan[TrapVariant],
    slots_before: int,
    recycled: Mapping[Material, int],
) -> str:
    lines = ["", "--- Recycled materials ---"]
    lines += [f"  {pretty(m):<28} +{n}" for m, n in recycled.items() if n]
    lines += ["", "--- Optimal crafting plan ---"]
    lines += [f"  {pretty(t):<28} craft {q}" for t, q in plan.crafts.items()]
    lines += ["", "--- Remaining materials ---"]
    lines += [f"  {pretty(m):<28} {n}" for m, n in plan.remaining.items()]
    lines += [
        "",
        f"Slots before: {slots_before}",
        f"Slots after:  {plan.total_slots}",
        f"Slots freed:  {slots_before - plan.total_slots}",
    ]
    return "\n".join(lines)


def run(
    schematics: Mapping[TrapVariant, Schematic] = DEFAULT_SCHEMATICS,
    limits: StackLimits = StackLimits(),
    input_fn: InputFn = input,
    output_fn: OutputFn = print,
) -> CraftingPlan[TrapVariant]:
    output_fn("Enter your current materials:")
    stock = prompt_counts(Material, input_fn, output_fn)
    output_fn("Enter the traps you currently own (they will be recycled):")
    owned = prompt_counts(schematics, input_fn, output_fn)

    recycled = recycled_materials(owned, schematics)
    plan = optimize_crafting(pooled_materials(stock, recycled), schematics, limits)

    slots_before = inventory_slots(stock, owned, limits)
    output_fn(format_report(plan, slots_before, recycled))
    return plan
