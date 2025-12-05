// SiteMap component: renders bed rectangles on an SVG map.
import React from 'react';

export interface SiteMapProps {
  beds: Array<{
    _id: string;
    name: string;
    widthFt: number;
    lengthFt: number;
    origin?: { x: number; y: number };
    orientationDeg?: number;
  }>;
  selectedBedId: string | null;
  onSelectBed: (bedId: string) => void;
}

export function SiteMap({ beds, selectedBedId, onSelectBed }: SiteMapProps) {
  if (!beds || beds.length === 0) {
    return <div className="text-center text-slate-600">No beds to display</div>;
  }

  const bedBoxes = beds.map((bed) => {
    const ox = bed.origin?.x ?? 0;
    const oy = bed.origin?.y ?? 0;
    return {
      ...bed,
      x1: ox,
      y1: oy,
      x2: ox + bed.widthFt,
      y2: oy + bed.lengthFt,
    };
  });

  const minX = Math.min(...bedBoxes.map((b) => b.x1));
  const minY = Math.min(...bedBoxes.map((b) => b.y1));
  const maxX = Math.max(...bedBoxes.map((b) => b.x2));
  const maxY = Math.max(...bedBoxes.map((b) => b.y2));

  const scaleX = 100 / Math.max(1, maxX - minX);
  const scaleY = 100 / Math.max(1, maxY - minY);

  return (
    <div className="w-full h-full border border-gray-300 bg-gray-50">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {bedBoxes.map((bed) => {
          const svgX = (bed.x1 - minX) * scaleX;
          const svgY = (bed.y1 - minY) * scaleY;
          const svgWidth = (bed.x2 - bed.x1) * scaleX;
          const svgHeight = (bed.y2 - bed.y1) * scaleY;
          const isSelected = bed._id === selectedBedId;

          return (
            <g key={bed._id}>
              <rect
                x={svgX}
                y={svgY}
                width={svgWidth}
                height={svgHeight}
                fill={isSelected ? '#86efac' : '#dcfce7'}
                stroke={isSelected ? '#14532d' : '#166534'}
                strokeWidth={isSelected ? 2.2 : 1.2}
                onClick={() => onSelectBed(bed._id)}
                style={{ cursor: 'pointer', filter: isSelected ? 'drop-shadow(0 0 6px rgba(22,101,52,0.35))' : undefined }}
              />
              <text
                x={svgX + svgWidth / 2}
                y={svgY + svgHeight / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="3"
                fill={isSelected ? '#0f3c1c' : '#14532d'}
              >
                {bed.name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
