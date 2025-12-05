import { useMemo, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../../../convex/functions/_generated/api';
import { CropPicker } from '../crops/CropPicker';

interface GardenCanvasProps {
  gardenId: string;
}

const SQUARE_SIZE_PX = 32;
const BED_GAP_PX = 16;

export function GardenCanvas({ gardenId }: GardenCanvasProps) {
  const beds = useQuery(api.beds.listBedsForGarden, { gardenId });
  const placements = useQuery(api.placements.listPlacementsForGarden, { gardenId });
  const crops = useQuery(api.crops.listCrops, {});

  const upsertPlacement = useMutation(api.placements.upsertPlacement);
  const removePlacement = useMutation(api.placements.removePlacement);

  const [zoom, setZoom] = useState(1);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<{
    bedId: string;
    row: number;
    col: number;
  } | null>(null);

  const cropById = useMemo(() => {
    return new Map((crops ?? []).map((crop) => [crop._id, crop]));
  }, [crops]);

  type PlacementDoc = NonNullable<typeof placements>[number];
  type BedDoc = NonNullable<typeof beds>[number];

  const placementsByBed = useMemo(() => {
    const grouped = new Map<string, Map<string, PlacementDoc>>();
    (placements ?? []).forEach((placement) => {
      const key = `${placement.squareRow}:${placement.squareCol}`;
      const bedMap = grouped.get(placement.bedId) ?? new Map();
      bedMap.set(key, placement);
      grouped.set(placement.bedId, bedMap);
    });
    return grouped;
  }, [placements]);

  const bedById = useMemo(() => {
    return new Map<string, BedDoc>((beds ?? []).map((bed) => [bed._id, bed] as [string, BedDoc]));
  }, [beds]);

  if (beds === undefined || placements === undefined || crops === undefined) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-700">Loading garden...</div>;
  }

  if (!beds || beds.length === 0) {
    return <div className="flex h-full items-center justify-center text-sm text-slate-700">No beds to display.</div>;
  }

  const bedBoxes = beds.map((bed) => {
    const leftPx = (bed.origin?.x ?? 0) * SQUARE_SIZE_PX;
    const topPx = (bed.origin?.y ?? 0) * SQUARE_SIZE_PX;
    const widthPx = bed.widthFt * SQUARE_SIZE_PX;
    const heightPx = bed.lengthFt * SQUARE_SIZE_PX;
    return {
      ...bed,
      leftPx,
      topPx,
      rightPx: leftPx + widthPx,
      bottomPx: topPx + heightPx,
    };
  });

  const minLeft = Math.min(...bedBoxes.map((b) => b.leftPx));
  const minTop = Math.min(...bedBoxes.map((b) => b.topPx));
  const maxRight = Math.max(...bedBoxes.map((b) => b.rightPx));
  const maxBottom = Math.max(...bedBoxes.map((b) => b.bottomPx));

  const canvasWidth = maxRight - minLeft + BED_GAP_PX * 2;
  const canvasHeight = maxBottom - minTop + BED_GAP_PX * 2;

  const handleSquareClick = async (bedId: string, row: number, col: number) => {
    const bed = bedById.get(bedId);
    if (!bed) return;

    const placementMap = placementsByBed.get(bedId);
    const existing = placementMap?.get(`${row}:${col}`);

    if (existing) {
      await removePlacement({ bedId, squareRow: row, squareCol: col });
      return;
    }

    setSelectedSquare({ bedId, row, col });
    setPickerOpen(true);
  };

  const applyPlacement = async (cropId: string) => {
    if (!selectedSquare) return;
    const bed = bedById.get(selectedSquare.bedId);
    if (!bed) return;

    await upsertPlacement({
      gardenId: bed.gardenId,
      areaId: bed.areaId ?? undefined,
      bedId: bed._id,
      squareRow: selectedSquare.row,
      squareCol: selectedSquare.col,
      cropId,
    });
    setPickerOpen(false);
    setSelectedSquare(null);
  };

  const closePicker = () => {
    setPickerOpen(false);
    setSelectedSquare(null);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-xs font-medium text-slate-700">Zoom</span>
        <div className="inline-flex rounded border border-slate-200 bg-white shadow-sm">
          <button
            type="button"
            className="px-2 py-1 text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
          >
            -
          </button>
          <span className="px-3 py-1 text-xs text-slate-600">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="px-2 py-1 text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => setZoom((z) => Math.min(2, Math.round((z + 0.1) * 10) / 10))}
          >
            +
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-auto rounded border border-slate-200 bg-slate-50 shadow-inner">
        <div
          className="relative"
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
        >
          {bedBoxes.map((bed) => {
            const placementMap = placementsByBed.get(bed._id) ?? new Map();
            return (
              <div
                key={bed._id}
                className="absolute rounded-md border-[3px] border-green-700 bg-green-200 shadow-sm"
                style={{
                  left: bed.leftPx - minLeft + BED_GAP_PX,
                  top: bed.topPx - minTop + BED_GAP_PX,
                  width: `${bed.widthFt * SQUARE_SIZE_PX}px`,
                  height: `${bed.lengthFt * SQUARE_SIZE_PX}px`,
                }}
              >
                <div className="absolute left-1/2 top-1 -translate-x-1/2 text-[11px] font-semibold text-green-900">
                  {bed.name}
                </div>

                <div
                  className="absolute inset-[6px] grid gap-[4px] bg-green-300/60"
                  style={{
                    gridTemplateColumns: `repeat(${bed.widthFt}, 1fr)`,
                    gridTemplateRows: `repeat(${bed.lengthFt}, 1fr)`,
                  }}
                >
                  {Array.from({ length: bed.lengthFt }).map((_, row) =>
                    Array.from({ length: bed.widthFt }).map((_, col) => {
                      const placement = placementMap.get(`${row}:${col}`);
                      const crop = placement ? cropById.get(placement.cropId) : undefined;
                      const label = crop ? crop.commonName.slice(0, 3).toUpperCase() : '';

                      return (
                        <button
                          key={`${bed._id}-${row}-${col}`}
                          className="flex h-full w-full items-center justify-center rounded-sm border border-green-800/60 bg-white/80 text-[10px] font-semibold text-green-900 transition hover:bg-white"
                          onClick={() => handleSquareClick(bed._id, row, col)}
                          title={placement ? crop?.commonName ?? 'Planted' : 'Click to plant'}
                        >
                          {placement && crops === undefined ? '...' : label}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {pickerOpen && selectedSquare && (
        <CropPicker
          onSelect={async (cropId) => {
            await applyPlacement(cropId);
          }}
          onClose={closePicker}
        />
      )}
    </div>
  );
}
