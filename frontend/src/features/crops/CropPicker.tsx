import { useQuery } from 'convex/react';
import { api } from '../../../../convex/functions/_generated/api';

type CropPickerProps = {
  onSelect: (cropId: string) => void;
  onClose: () => void;
};

export function CropPicker({ onSelect, onClose }: CropPickerProps) {
  const crops = useQuery(api.crops.listCrops, {});

  const handleSelect = (cropId: string) => {
    onSelect(cropId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20">
      <div className="w-full max-w-md rounded border border-slate-200 bg-white p-4 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-800">Pick a crop</h2>
          <button
            type="button"
            className="text-xs text-slate-500 hover:text-slate-700"
            onClick={onClose}
          >
            Close
          </button>
        </div>

        {crops === undefined && (
          <p className="text-xs text-slate-600">Loading crops...</p>
        )}

        {crops?.length === 0 && (
          <p className="text-xs text-slate-600">No crops available.</p>
        )}

        {crops && crops.length > 0 && (
          <div className="grid grid-cols-1 gap-2">
            {crops.map((crop) => (
              <button
                key={crop._id}
                type="button"
                className="flex items-start justify-between rounded border border-slate-200 px-3 py-2 text-left text-sm hover:border-slate-300 hover:bg-slate-50"
                onClick={() => handleSelect(crop._id)}
              >
                <span className="text-slate-800">{crop.commonName}</span>
                {crop.varietyName && (
                  <span className="text-xs text-slate-500">{crop.varietyName}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
