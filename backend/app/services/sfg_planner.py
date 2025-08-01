"""Deterministic square-foot-garden layout planner (v0.1).

The algorithm is intentionally simple:

1.  Each bed is considered a `length_ft × width_ft` grid of *cells*.
2.  A plant's `spacing` (in inches) is converted to the number of plants that
    fit into a single 1-foot-square cell using the classical square-foot-
    gardening formula::

        plants_per_cell = max(1, round((12 / spacing) ** 2))

   e.g. 6-inch spacing ⇒ 4 plants per cell, 3-inch spacing ⇒ 16.
3.  The number of *cells* required for a target is::

        cells_required = ceil(desired_qty_plants / plants_per_cell)

4.  Targets are processed in stable priority order (high → med → low, then
    alphabetically by *plant_id* for determinism) and assigned to the first
    cell whose neighbours contain no *incompatible* plants.
5.  If the sum of `cells_required` exceeds the bed capacity we raise
   `OverSubscriptionError`.
6.  If, while respecting companion constraints, the algorithm cannot find a
   feasible arrangement we raise `CompanionConflictError`.

The planner is *pure*: no database or IO access, making it easy to unit-test
and embed in client-side code later.
"""

from __future__ import annotations

import math
from typing import Dict, List, Mapping

from ..models.types import CropTargetSpec, PlantData

__all__ = [
    "OverSubscriptionError",
    "CompanionConflictError",
    "generate_layout",
]


class OverSubscriptionError(RuntimeError):
    """Raised when requested plants cannot physically fit in the bed."""


class CompanionConflictError(RuntimeError):
    """Raised when companion-planting rules make a layout impossible."""


def _plants_per_cell(spacing_in: float) -> int:
    """Return how many plants fit into a single 12″×12″ cell."""

    return max(1, round((12.0 / spacing_in) ** 2))


def _cell_neighbours(idx: int, width: int, height: int) -> list[int]:
    """Return indices of the 8-way neighbours for *idx* in the grid."""

    row, col = divmod(idx, width)
    nbs: list[int] = []
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr == 0 and dc == 0:
                continue
            r, c = row + dr, col + dc
            if 0 <= r < height and 0 <= c < width:
                nbs.append(r * width + c)
    return nbs


def generate_layout(
    *,
    length_ft: int,
    width_ft: int,
    targets: List[CropTargetSpec],
    catalog: Mapping[str, PlantData],
) -> Dict[int, str]:
    """Compute a plant layout.

    Parameters
    ----------
    length_ft / width_ft
        Physical bed size in 1-foot increments.
    targets
        Desired crop plan.
    catalog
        Lookup mapping ``plant_id → PlantData``.

    Returns
    -------
    dict[int, str]
        Mapping of `cell_index → plant_id` (one plant *type* per cell).
    """

    if length_ft <= 0 or width_ft <= 0:
        raise ValueError("Bed dimensions must be positive integers")

    total_cells = length_ft * width_ft

    # Pre-compute required cells for each target.
    target_state: list[dict] = []
    cells_required_sum = 0
    for t in targets:
        if t.plant_id not in catalog:
            raise KeyError(f"Plant {t.plant_id!r} not found in catalog")

        plants_per_cell = _plants_per_cell(catalog[t.plant_id].spacing)
        cells_needed = math.ceil(t.desired_qty_plants / plants_per_cell)

        cells_required_sum += cells_needed
        target_state.append(
            {
                "spec": t,
                "cells_needed": cells_needed,
                "allocated": 0,
            }
        )

    if cells_required_sum > total_cells:
        raise OverSubscriptionError(
            f"Requested {cells_required_sum} cells but bed holds only {total_cells}"
        )

    # Sort by priority (high→med→low) then id for stability.
    priority_order = {"high": 0, "med": 1, "low": 2}
    target_state.sort(key=lambda d: (priority_order[d["spec"].priority], d["spec"].plant_id))

    width, height = width_ft, length_ft  # alias
    layout: dict[int, str] = {}

    # Simple greedy placement.
    for cell_idx in range(total_cells):
        if all(ts["allocated"] >= ts["cells_needed"] for ts in target_state):
            break  # done early

        # Check what plants are adjacent already.
        adjacent_plants = {layout[n] for n in _cell_neighbours(cell_idx, width, height) if n in layout}

        for ts in target_state:
            if ts["allocated"] >= ts["cells_needed"]:
                continue

            plant_id = ts["spec"].plant_id
            incompatible = set(catalog[plant_id].incompatible or [])

            # Any conflict with neighbours?
            if adjacent_plants & incompatible:
                continue

            # Assign cell to this plant.
            layout[cell_idx] = plant_id
            ts["allocated"] += 1
            break  # move to next cell

    # Verify that all targets were fully allocated.
    unplaced = [ts for ts in target_state if ts["allocated"] < ts["cells_needed"]]
    if unplaced:
        missing = {ts["spec"].plant_id: ts["cells_needed"] - ts["allocated"] for ts in unplaced}
        raise CompanionConflictError(f"Unable to satisfy placement for: {missing}")

    return layout

