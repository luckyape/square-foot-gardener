import { FormEvent, useMemo, useState } from 'react';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';

interface AreaListProps {
  gardenId: string;
  activeAreaId: string | null;
  onActiveAreaChange: (areaId: string | null) => void;
}

const areaKinds = [
  { value: 'field', label: 'Field' },
  { value: 'greenhouse', label: 'Greenhouse' },
  { value: 'raisedBeds', label: 'Raised beds' },
  { value: 'orchardEdge', label: 'Orchard edge' },
  { value: 'containers', label: 'Containers' },
  { value: 'other', label: 'Other' },
] as const;

type AreaKindValue = (typeof areaKinds)[number]['value'];

export function AreaList({ gardenId, activeAreaId, onActiveAreaChange }: AreaListProps) {
  const { data: areas } = useRepoQuery(() => repo.listAreas(gardenId), [gardenId]);

  const [name, setName] = useState('');
  const [kind, setKind] = useState<AreaKindValue>(areaKinds[0]?.value ?? 'field');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedAreas = useMemo(() => {
    if (!areas) return [];
    return [...areas].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  }, [areas]);

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Name is required');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const next = await repo.upsertArea({ gardenId, name: trimmed, kind });
      onActiveAreaChange(next.id);
      setName('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add area';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async (areaId: string, currentName: string) => {
    const next = window.prompt('Rename area', currentName)?.trim();
    if (!next) return;
    await repo.upsertArea({ id: areaId, gardenId, name: next });
  };

  const handleDelete = async (areaId: string) => {
    const confirmed = window.confirm('Delete this area? Beds are not reassigned in this version.');
    if (!confirmed) return;
    await repo.deleteArea(areaId);
    if (activeAreaId === areaId) {
      onActiveAreaChange(null);
    }
  };

  return (
    <div className="flex h-full flex-col rounded border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900">Areas</div>
      <div className="flex-1 space-y-2 overflow-auto px-3 py-2 text-sm text-slate-800">
        {areas === undefined && <p className="text-xs text-slate-500">Loading areas...</p>}
        {areas !== undefined && sortedAreas.length === 0 && (
          <p className="text-xs text-slate-500">No areas yet. Create one below.</p>
        )}

        {sortedAreas.map((area) => {
          const isActive = area.id === activeAreaId;
          return (
            <div
              key={area.id}
              className={`flex items-center justify-between rounded border px-2 py-1 text-xs shadow-sm ${
                isActive ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white'
              }`}
            >
              <button
                type="button"
                className="flex-1 text-left font-semibold text-slate-800 hover:text-slate-900"
                onClick={() => onActiveAreaChange(area.id)}
              >
                <div>{area.name}</div>
                <div className="text-[11px] font-normal text-slate-600">{area.kind}</div>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  onClick={() => handleRename(area.id, area.name)}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="rounded border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                  onClick={() => handleDelete(area.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleCreate} className="space-y-2 border-t border-slate-200 px-3 py-3 text-sm">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded border border-slate-200 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
            placeholder="North field"
            required
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700">Kind</label>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as AreaKindValue)}
            className="w-full rounded border border-slate-200 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none"
          >
            {areaKinds.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
        >
          {saving ? 'Adding...' : 'Add Area'}
        </button>
      </form>
    </div>
  );
}
