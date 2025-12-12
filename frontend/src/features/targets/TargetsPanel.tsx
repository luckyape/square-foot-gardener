import { useMemo, useState } from 'react';
import { TargetEditor } from './TargetEditor';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';

interface TargetsPanelProps {
  gardenId: string;
}

export function TargetsPanel({ gardenId }: TargetsPanelProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const { data: targets } = useRepoQuery(() => repo.listCropTargets(gardenId), [gardenId]);
  const { data: crops } = useRepoQuery(() => repo.listCrops(), []);
  const { data: placements } = useRepoQuery(() => repo.listPlacements(gardenId), [gardenId]);

  const cropsById = useMemo(() => new Map((crops ?? []).map((c) => [c.id, c])), [crops]);

  const progress = useMemo(() => {
    if (!targets) return undefined;
    return targets.map((target) => {
      const relevantPlacements = (placements ?? []).filter((placement) => {
        if (placement.gardenId !== target.gardenId) return false;
        if ((target.areaId ?? null) !== null && (placement.areaId ?? null) !== (target.areaId ?? null)) return false;
        if ((target.bedId ?? null) !== null && (placement.bedId ?? null) !== (target.bedId ?? null)) return false;
        return placement.cropId === target.cropId;
      });

      let assignedPlants = 0;
      let plantedPlants = 0;
      let harvestedPlants = 0;
      relevantPlacements.forEach((placement) => {
        const perSquare = placement.plantsInSquare ?? cropsById.get(placement.cropId)?.spacingPerSquare ?? 1;
        const status =
          placement.status ??
          (placement.actualHarvestDate
            ? 'harvested'
            : placement.actualSowDate
              ? 'planted'
              : 'planned');
        assignedPlants += perSquare;
        if (status !== 'planned') plantedPlants += perSquare;
        if (status === 'harvested') harvestedPlants += perSquare;
      });

      const cropInfo = cropsById.get(target.cropId);

      return {
        targetId: target.id,
        gardenId: target.gardenId,
        areaId: target.areaId,
        bedId: target.bedId,
        cropId: target.cropId,
        targetPlants: target.targetPlants,
        minPlants: target.minPlants,
        maxPlants: target.maxPlants,
        assignedPlants,
        plantedPlants,
        harvestedPlants,
        cropCommonName: cropInfo?.commonName,
        cropVarietyName: cropInfo?.varietyName,
      };
    });
  }, [targets, placements, cropsById]);

  const sortedTargets = useMemo(() => (progress ?? []).sort((a, b) => (a.cropCommonName ?? '').localeCompare(b.cropCommonName ?? '')), [progress]);
  const existingTargets = useMemo(
    () =>
      (progress ?? []).map((target) => ({
        targetId: target.targetId,
        cropId: target.cropId,
        targetPlants: target.targetPlants,
        minPlants: target.minPlants,
        maxPlants: target.maxPlants,
        cropCommonName: target.cropCommonName,
        cropVarietyName: target.cropVarietyName,
      })),
    [progress]
  );

  const isLoading = !progress;
  const hasTargets = !!progress && progress.length > 0;

  return (
    <aside className="text-sm text-slate-700">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">Targets</h2>
        <button
          type="button"
          onClick={() => setEditorOpen(true)}
          className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50"
        >
          + Add target
        </button>
      </div>

      {editorOpen && (
        <div className="mb-4">
          <TargetEditor
            gardenId={gardenId}
            existingTargets={existingTargets}
            onDone={() => setEditorOpen(false)}
            onCancel={() => setEditorOpen(false)}
          />
        </div>
      )}

      {isLoading && <p className="text-xs text-slate-500">Loading targets...</p>}

      {!isLoading && !hasTargets && <p className="text-xs text-slate-500">No targets set yet.</p>}

      {hasTargets && (
        <div className="space-y-3">
          {sortedTargets.map((target) => {
            const assignedPct = target.targetPlants > 0 ? Math.min(1, target.assignedPlants / target.targetPlants) : 0;
            const plantedPct = target.targetPlants > 0 ? Math.min(1, target.plantedPlants / target.targetPlants) : 0;
            const harvestedPct = target.targetPlants > 0 ? Math.min(1, target.harvestedPlants / target.targetPlants) : 0;

            const label = target.cropCommonName ?? 'Unknown crop';

            return (
              <div key={target.targetId} className="rounded border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex items-center justify-between text-xs font-medium text-slate-800">
                  <span>{label}</span>
                  <span>
                    {target.assignedPlants}/{target.targetPlants}
                  </span>
                </div>

                <div className="mt-2 h-2 w-full rounded bg-gray-200">
                  <div
                    className="h-full rounded bg-green-400"
                    style={{ width: `${assignedPct * 100}%` }}
                  />
                </div>
                <div className="mt-1 flex gap-2 text-[11px] text-slate-600">
                  <span className="text-green-700">Planted {target.plantedPlants}</span>
                  <span className="text-green-900">Harvested {target.harvestedPlants}</span>
                </div>
                <div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                  <span className="inline-block h-2 w-2 rounded-sm bg-green-400" />
                  <span className="inline-block h-2 w-2 rounded-sm bg-green-500" />
                  <span className="inline-block h-2 w-2 rounded-sm bg-green-700" />
                  <span>Assigned / Planted / Harvested</span>
                </div>
                <div className="mt-1 h-1 w-full rounded bg-gray-200">
                  <div className="h-full rounded bg-green-500" style={{ width: `${plantedPct * 100}%` }} />
                </div>
                <div className="mt-1 h-1 w-full rounded bg-gray-200">
                  <div className="h-full rounded bg-green-700" style={{ width: `${harvestedPct * 100}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
