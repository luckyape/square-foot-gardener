from __future__ import annotations

import pytest

from backend.app.models.types import CropTargetSpec, PlantData
from backend.app.services.sfg_planner import (
    CompanionConflictError,
    OverSubscriptionError,
    generate_layout,
)


TOMATO = PlantData(id="tomato", spacing=12, incompatible=["broccoli"])
LETTUCE = PlantData(id="lettuce", spacing=6, incompatible=[])
BROCCOLI = PlantData(id="broccoli", spacing=12, incompatible=["tomato"])


def test_tomato_lettuce_happy_path() -> None:
    """Two common crops should fit in a 2×2 bed without issue."""

    targets = [
        CropTargetSpec(plant_id="tomato", desired_qty_plants=2, priority="high"),
        CropTargetSpec(plant_id="lettuce", desired_qty_plants=8, priority="med"),
    ]

    layout = generate_layout(
        length_ft=2,
        width_ft=2,
        targets=targets,
        catalog={p.id: p for p in (TOMATO, LETTUCE)},
    )

    # Bed has 4 cells, they should all be allocated.
    assert len(layout) == 4

    # Verify counts per crop.
    assert sum(1 for v in layout.values() if v == "tomato") == 2
    assert sum(1 for v in layout.values() if v == "lettuce") == 2  # 8 plants / 4 per cell


def test_over_subscription_raises() -> None:
    """Requesting more plants than the bed holds triggers error."""

    targets = [CropTargetSpec(plant_id="tomato", desired_qty_plants=2)]

    with pytest.raises(OverSubscriptionError):
        generate_layout(
            length_ft=1,
            width_ft=1,
            targets=targets,
            catalog={"tomato": TOMATO},
        )


def test_companion_conflict_detection() -> None:
    """Incompatible crops cannot be placed adjacent – expect error for 1×2 bed."""

    targets = [
        CropTargetSpec(plant_id="tomato", desired_qty_plants=1),
        CropTargetSpec(plant_id="broccoli", desired_qty_plants=1),
    ]

    with pytest.raises(CompanionConflictError):
        generate_layout(
            length_ft=1,
            width_ft=2,
            targets=targets,
            catalog={p.id: p for p in (TOMATO, BROCCOLI)},
        )

