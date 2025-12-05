import { useMutation, useQuery } from 'convex/react';
import { api } from '../../../../convex/functions/_generated/api';

interface BedGridProps {
  bedId: string;
  defaultCropId: string;
}

export function BedGrid({ bedId, defaultCropId }: BedGridProps) {
  const bed = useQuery(api.beds.getBed, { bedId });
  const placements = useQuery(api.placements.listPlacementsForBed, { bedId });

  const upsertPlacement = useMutation(api.placements.upsertPlacement);
  const removePlacement = useMutation(api.placements.removePlacement);

  const handleSquareClick = async (row: number, col: number, hasPlacement: boolean) => {
    if (!bed) return;

    if (!hasPlacement) {
      await upsertPlacement({
        gardenId: bed.gardenId,
        areaId: bed.areaId ?? undefined,
        bedId,
        squareRow: row,
        squareCol: col,
        cropId: defaultCropId,
      });
      return;
    }

    await removePlacement({ bedId, squareRow: row, squareCol: col });
  };

  if (bed === undefined) return <div>Loading...</div>;
  if (bed === null) return <div>Bed not found.</div>;

  const rows = bed.lengthFt;
  const cols = bed.widthFt;

  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: rows }).map((_, row) =>
        Array.from({ length: cols }).map((_, col) => {
          const placement = placements?.find(
            (p) => p.squareRow === row && p.squareCol === col
          );
          const label = placement ? 'X' : '';
          return (
            <button
              key={`${row}-${col}`}
              className="border border-gray-300 aspect-square flex items-center justify-center text-xs"
              onClick={() => handleSquareClick(row, col, !!placement)}
            >
              {label}
            </button>
          );
        })
      )}
    </div>
  );
}
