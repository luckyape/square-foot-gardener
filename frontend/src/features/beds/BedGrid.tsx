import { useMemo, useState } from 'react';
import { CropPicker } from '../crops/CropPicker';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';

interface BedGridProps {
  bedId: string;
}

export function BedGrid({ bedId }: BedGridProps) {
  const { data: bed } = useRepoQuery(() => repo.getBed(bedId), [bedId]);
  const { data: placements } = useRepoQuery(() => repo.listPlacements(bed?.gardenId ?? ''), [bed?.gardenId]);
  const { data: crops } = useRepoQuery(() => repo.listCrops(), []);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<{ row: number; col: number } | null>(
    null
  );

  const bedPlacements = useMemo(
    () => (placements ?? []).filter((p) => p.bedId === bedId),
    [placements, bedId]
  );

  const cropNameById = useMemo(() => {
    return new Map<string, string>((crops ?? []).map((crop) => [crop.id, crop.commonName]));
  }, [crops]);

  const handleSquareClick = async (row: number, col: number, hasPlacement: boolean) => {
    if (!bed) return;

    if (!hasPlacement) {
      setSelectedSquare({ row, col });
      setPickerOpen(true);
      return;
    }

    await repo.togglePlacement({ bedId, row, col, cropId: '', gardenId: bed.gardenId, areaId: bed.areaId });
  };

  if (bed === undefined || crops === undefined) return <div>Loading...</div>;
  if (bed === null) return <div>Bed not found.</div>;
  if (!crops || crops.length === 0) return <div>No crops available.</div>;

  const rows = bed.lengthFt;
  const cols = bed.widthFt;
  const bedWidthPx = 320;
  const bedHeightPx = bed.widthFt > 0 ? (bed.lengthFt / bed.widthFt) * bedWidthPx : bedWidthPx;

  const sizeLabel = `${rows} x ${cols} squares`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="text-xl font-semibold text-slate-900">{bed.name}</p>
          <p className="text-xs text-slate-600">{sizeLabel}</p>
        </div>
      </div>

      <div
        className="relative overflow-hidden rounded-md border-4 border-green-700 bg-green-200 shadow-sm"
        style={{ width: `${bedWidthPx}px`, height: `${bedHeightPx}px` }}
      >
        <div
          className="absolute inset-2 grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
            gap: '6px',
          }}
        >
          {Array.from({ length: rows }).map((_, row) =>
            Array.from({ length: cols }).map((_, col) => {
              const placement = bedPlacements.find((p) => p.squareRow === row && p.squareCol === col);
              const cropName = placement
                ? cropNameById.get(placement.cropId) ?? 'Planted'
                : '';
              const label = placement ? cropName.slice(0, 3).toUpperCase() : '';

              return (
                <button
                  key={`${row}-${col}`}
                  className="flex h-full w-full items-center justify-center rounded-sm border border-green-800/70 bg-white/80 text-[11px] font-semibold text-green-900 transition hover:bg-white"
                  onClick={() => handleSquareClick(row, col, !!placement)}
                  title={placement ? cropName : 'Click to plant selected crop'}
                >
                  {placement && crops === undefined ? '…' : label}
                </button>
              );
            })
          )}
        </div>
      </div>

      {pickerOpen && selectedSquare && bed && (
        <CropPicker
          onSelect={async (cropId) => {
            await repo.togglePlacement({
              gardenId: bed.gardenId,
              areaId: bed.areaId,
              bedId: bed.id,
              row: selectedSquare.row,
              col: selectedSquare.col,
              cropId,
            });
            setPickerOpen(false);
            setSelectedSquare(null);
          }}
          onClose={() => {
            setPickerOpen(false);
            setSelectedSquare(null);
          }}
        />
      )}
    </div>
  );
}
