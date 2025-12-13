import { useState } from 'react';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';
import { getStatusStyle, type PlacementStatus } from './statusStyles';

interface CellDetailsProps {
  gardenId: string;
  cells: Array<{ bedId: string; row: number; col: number }>;
  onClose: () => void;
}

export function CellDetails({ gardenId, cells, onClose }: CellDetailsProps) {
  const { data: placements } = useRepoQuery(() => repo.listPlacements(gardenId), [gardenId]);
  
  const [note, setNote] = useState('');
  const [asDateLog, setAsDateLog] = useState(false);
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveNote = async () => {
    const trimmed = note.trim();
    if (!trimmed) return;
    if (asDateLog && !targetDate) return;

    setIsSubmitting(true);
    try {
      await Promise.all(
        cells.map((cell) =>
          repo.logCellEvent({
            gardenId,
            bedId: cell.bedId,
            squareRow: cell.row,
            squareCol: cell.col,
            type: asDateLog ? 'user_date' : 'note',
            content: trimmed,
            targetDate: asDateLog ? targetDate : undefined,
          })
        )
      );
      setNote('');
      setAsDateLog(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // We need to fetch the placements for these cells to know their current status and crop.
  // Since we don't have gardenId easily here without fetching bed first, 
  // maybe we should pass the gardenId to CellDetails.
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-4 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            {cells.length > 1 ? `${cells.length} Cells Selected` : 'Cell Details'}
          </h2>
          <button
            type="button"
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            onClick={onClose}
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* Status Selection */}
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Update Status
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['planned', 'planted', 'ready', 'harvested'] as PlacementStatus[]).map((status) => {
                const style = getStatusStyle(status);
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => {
                      repo.updatePlacementsStatus(cells, status);
                      // Log status change for all cells
                      cells.forEach(cell => {
                        repo.logCellEvent({
                          gardenId,
                          bedId: cell.bedId,
                          squareRow: cell.row,
                          squareCol: cell.col,
                          type: 'status_change',
                          newStatus: status,
                        });
                      });
                      onClose();
                    }}
                    className={`flex items-center justify-center rounded border px-3 py-2 text-sm font-medium transition-colors ${style.bg} ${style.border} ${style.text} hover:opacity-80`}
                  >
                    {style.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Note Taking */}
          <div>
            <label htmlFor="note" className="mb-2 block text-sm font-medium text-slate-700">
              Add Note
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Record observation..."
                className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSaveNote();
                  }
                }}
              />
              <button
                type="button"
                disabled={!note.trim() || (asDateLog && !targetDate) || isSubmitting}
                onClick={handleSaveNote}
                className="rounded bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
              >
                Save
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={asDateLog}
                  onChange={(e) => setAsDateLog(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-green-600 focus:ring-green-500"
                />
                <span>Add target date</span>
              </label>
              {asDateLog && (
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span>Target</span>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="rounded border border-slate-300 px-2 py-1 text-xs focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Logs (Single Cell Only) */}
          {cells.length === 1 && (
            <CellLogs bedId={cells[0].bedId} row={cells[0].row} col={cells[0].col} />
          )}
          
          {/* Actions */}
          <div className="border-t border-slate-100 pt-4">
             <button
               type="button"
               className="w-full rounded border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
               onClick={() => {
                 if (confirm('Are you sure you want to clear these cells?')) {
                   repo.removePlacements(cells);
                   onClose();
                 }
               }}
             >
               Clear / Remove Crop
             </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CellLogs({ bedId, row, col }: { bedId: string; row: number; col: number }) {
  const { data: logs } = useRepoQuery(() => repo.listCellLogs(bedId, row, col), [bedId, row, col]);

  if (!logs || logs.length === 0) return null;

  return (
    <div className="max-h-40 overflow-y-auto rounded border border-slate-100 bg-slate-50 p-2">
      <h3 className="mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">History</h3>
      <div className="space-y-2">
        {logs.map((log) => {
          const createdAt = new Date(log.createdAt).toLocaleDateString();
          const target = log.targetDate ? new Date(log.targetDate).toLocaleDateString() : null;
          const label =
            log.type === 'status_change'
              ? 'Status Change'
              : log.type === 'user_date'
              ? 'Date Log'
              : log.type === 'assistant_note'
              ? 'Assistant Note'
              : 'Note';

          return (
            <div key={log.id} className="text-sm">
              <div className="flex items-baseline justify-between">
                <span className="font-medium text-slate-700">{label}</span>
                <span className="text-xs text-slate-400">{createdAt}</span>
              </div>
              <p className="text-slate-600">
                {log.type === 'status_change'
                  ? `Changed to ${log.newStatus}`
                  : log.type === 'user_date'
                  ? `${target ? `Target ${target}` : 'Target date not set'}${log.content ? ` — ${log.content}` : ''}`
                  : log.content}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
