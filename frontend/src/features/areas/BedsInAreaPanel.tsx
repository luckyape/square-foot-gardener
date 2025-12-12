import { useMemo } from 'react';
import type React from 'react';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';

interface BedsInAreaPanelProps {
  gardenId: string;
  activeAreaId: string | null;
}

export function BedsInAreaPanel({ gardenId, activeAreaId }: BedsInAreaPanelProps) {
  const { data: beds } = useRepoQuery(() => repo.listBeds(gardenId), [gardenId]);

  const { assigned, unassigned } = useMemo(() => {
    if (!beds) return { assigned: [], unassigned: [] };
    if (!activeAreaId) return { assigned: [], unassigned: beds };
    return {
      assigned: beds.filter((b) => b.areaId === activeAreaId),
      unassigned: beds.filter((b) => !b.areaId),
    };
  }, [beds, activeAreaId]);

  const assignBed = async (bedId: string) => {
    if (!activeAreaId) return;
    await repo.assignBedToArea(bedId, activeAreaId);
  };

  const unassignBed = async (bedId: string) => {
    await repo.assignBedToArea(bedId, undefined);
  };

  const renderBedRow = (bed: NonNullable<typeof beds>[number], action: React.ReactNode) => {
    return (
      <div
        key={bed.id}
        className="flex items-center justify-between rounded border border-slate-200 bg-white px-2 py-1 text-xs shadow-sm"
      >
        <div className="flex-1 pr-2">
          <div className="font-semibold text-slate-800">{bed.name}</div>
          <div className="text-[11px] text-slate-600">
            {bed.widthFt}ft × {bed.lengthFt}ft
          </div>
        </div>
        {action}
      </div>
    );
  };

  return (
    <div className="flex flex-col rounded border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900">Beds</div>
      <div className="flex-1 space-y-2 overflow-auto px-3 py-2 text-sm text-slate-800">
        {beds === undefined && <p className="text-xs text-slate-500">Loading beds...</p>}
        {beds === null && <p className="text-xs text-red-600">Failed to load beds.</p>}

        {!activeAreaId && beds && beds.length > 0 && (
          <div className="space-y-1 text-xs text-slate-600">
            <p>Select an area to assign beds.</p>
            <div className="space-y-1">
              {beds.map((bed) => (
                <div
                  key={bed.id}
                  className="flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px]"
                >
                  <span>
                    {bed.name} {bed.areaId ? `(area: ${bed.areaId})` : '(unassigned)'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeAreaId && beds && (
          <>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Beds in this area</div>
              {assigned.length === 0 && <p className="text-[11px] text-slate-500">None assigned yet.</p>}
              {assigned.map((bed) =>
                renderBedRow(
                  bed,
                  <button
                    type="button"
                    className="rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    onClick={() => unassignBed(bed.id)}
                  >
                    Remove
                  </button>
                )
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700">Unassigned beds</div>
              {unassigned.length === 0 && <p className="text-[11px] text-slate-500">All beds are assigned.</p>}
              {unassigned.map((bed) =>
                renderBedRow(
                  bed,
                  <button
                    type="button"
                    className="rounded bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                    onClick={() => assignBed(bed.id)}
                    disabled={!activeAreaId}
                  >
                    Assign
                  </button>
                )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
