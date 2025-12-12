import { FormEvent, useEffect, useMemo, useState } from 'react';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';

interface TargetEditorProps {
  gardenId: string;
  existingTargets: Array<{
    targetId: string;
    cropId: string;
    targetPlants: number;
    minPlants?: number;
    maxPlants?: number;
    cropCommonName?: string;
    cropVarietyName?: string;
  }>;
  onDone: () => void;
  onCancel?: () => void;
}

export function TargetEditor({ gardenId, existingTargets, onDone, onCancel }: TargetEditorProps) {
  const { data: crops } = useRepoQuery(() => repo.listCrops(), []);

  const cropOptions = useMemo(() => crops ?? [], [crops]);

  const [selectedCropId, setSelectedCropId] = useState<string>('');
  const [targetPlants, setTargetPlants] = useState<string>('');
  const [minPlants, setMinPlants] = useState<string>('');
  const [maxPlants, setMaxPlants] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    if (!selectedCropId && cropOptions.length > 0) {
      setSelectedCropId(cropOptions[0].id);
    }
  }, [cropOptions, selectedCropId]);

  useEffect(() => {
    const existing = existingTargets.find((t) => t.cropId === selectedCropId);
    if (existing) {
      setTargetPlants(existing.targetPlants.toString());
      setMinPlants(existing.minPlants !== undefined ? existing.minPlants.toString() : '');
      setMaxPlants(existing.maxPlants !== undefined ? existing.maxPlants.toString() : '');
    } else {
      setTargetPlants('');
      setMinPlants('');
      setMaxPlants('');
    }
    setNotes('');
  }, [existingTargets, selectedCropId]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!gardenId) return;
    if (!selectedCropId) {
      setError('Please choose a crop.');
      return;
    }

    const targetCount = Number(targetPlants);
    const minCount = minPlants === '' ? undefined : Number(minPlants);
    const maxCount = maxPlants === '' ? undefined : Number(maxPlants);

    if (!Number.isFinite(targetCount) || targetCount <= 0) {
      setError('Target plants must be greater than 0.');
      return;
    }

    setError(null);
    setSaving(true);

    try {
      await repo.upsertCropTarget({
        gardenId,
        cropId: selectedCropId,
        targetPlants: targetCount,
        minPlants: minCount,
        maxPlants: maxCount,
        notes: notes.trim() ? notes.trim() : undefined,
      });
      onDone();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save target';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const renderCropLabel = (crop: (typeof cropOptions)[number]) => {
    const common = crop.commonName ?? 'Unnamed crop';
    const variety = crop.varietyName ? ` (${crop.varietyName})` : '';
    return `${common}${variety}`;
  };

  return (
    <div className="rounded border border-slate-200 bg-slate-50 p-3 shadow-sm">
      <h3 className="mb-2 text-sm font-semibold text-slate-900">Add / Edit Target</h3>
      <form className="space-y-3 text-sm" onSubmit={handleSubmit}>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700">Crop</label>
          <select
            value={selectedCropId}
            onChange={(e) => setSelectedCropId(e.target.value)}
            className="w-full rounded border border-slate-200 bg-white px-2 py-1 text-sm focus:border-green-500 focus:outline-none"
            required
            disabled={!crops}
          >
            {cropOptions.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {renderCropLabel(crop)}
              </option>
            ))}
          </select>
          {!crops && <p className="text-[11px] text-slate-500">Loading crops...</p>}
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700">Target plants</label>
          <input
            type="number"
            min={1}
            required
            value={targetPlants}
            onChange={(e) => setTargetPlants(e.target.value)}
            className="w-full rounded border border-slate-200 px-2 py-1 text-sm focus:border-green-500 focus:outline-none"
            placeholder="e.g. 12"
          />
        </div>

        <div className="flex gap-2">
          <div className="w-1/2 space-y-1">
            <label className="block text-xs font-medium text-slate-700">Min plants (optional)</label>
            <input
              type="number"
              min={0}
              value={minPlants}
              onChange={(e) => setMinPlants(e.target.value)}
              className="w-full rounded border border-slate-200 px-2 py-1 text-sm focus:border-green-500 focus:outline-none"
              placeholder=""
            />
          </div>
          <div className="w-1/2 space-y-1">
            <label className="block text-xs font-medium text-slate-700">Max plants (optional)</label>
            <input
              type="number"
              min={0}
              value={maxPlants}
              onChange={(e) => setMaxPlants(e.target.value)}
              className="w-full rounded border border-slate-200 px-2 py-1 text-sm focus:border-green-500 focus:outline-none"
              placeholder=""
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-slate-700">Notes (optional)</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded border border-slate-200 px-2 py-1 text-sm focus:border-green-500 focus:outline-none"
            placeholder="Any notes for this target"
          />
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={saving || !selectedCropId}
            className="rounded bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-green-300"
          >
            {saving ? 'Saving...' : 'Save target'}
          </button>
          <button
            type="button"
            onClick={onCancel ?? onDone}
            className="rounded border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
