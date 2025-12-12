import { useEffect, useMemo, useState } from 'react';
import type React from 'react';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';
import { getAreaStyle } from '../garden/areaStyles';

interface AreaLayoutCanvasProps {
  gardenId: string;
  activeAreaId: string | null;
  onActiveAreaChange: (areaId: string | null) => void;
}

const UNIT_TO_PX = 20; // 1 foot = 20 px
const MIN_AREA_WIDTH_FT = 6;
const MIN_AREA_HEIGHT_FT = 4;
const AREA_PADDING_FT = 1.5;
type Stacking = 'horizontal' | 'vertical';

export function AreaLayoutCanvas({ gardenId, activeAreaId, onActiveAreaChange }: AreaLayoutCanvasProps) {
  const { data: areas } = useRepoQuery(() => repo.listAreas(gardenId), [gardenId]);
  const { data: beds } = useRepoQuery(() => repo.listBeds(gardenId), [gardenId]);

  const [draggingAreaId, setDraggingAreaId] = useState<string | null>(null);
  const [dragStartMouse, setDragStartMouse] = useState<{ x: number; y: number } | null>(null);
  const [dragStartLayout, setDragStartLayout] = useState<{ x: number; y: number; orientationDeg?: number; stacking?: Stacking } | null>(null);
  const [previewLayout, setPreviewLayout] = useState<{
    areaId: string;
    layout: { x: number; y: number; orientationDeg?: number; stacking?: Stacking };
  } | null>(null);
  const [angleInput, setAngleInput] = useState<number>(0);
  const [stackingInput, setStackingInput] = useState<Stacking>('horizontal');

  // Clear drag state if the area list changes (e.g., deletion).
  useEffect(() => {
    if (draggingAreaId && !areas?.find((a) => a.id === draggingAreaId)) {
      setDraggingAreaId(null);
      setDragStartMouse(null);
      setDragStartLayout(null);
      setPreviewLayout(null);
    }
  }, [areas, draggingAreaId]);

  const resolveLayout = (area: NonNullable<typeof areas>[number]) => {
    if (previewLayout && previewLayout.areaId === area.id) {
      return previewLayout.layout;
    }
    return area.layout ?? { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' };
  };

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!draggingAreaId || !dragStartMouse || !dragStartLayout) return;
    event.preventDefault();
    const dx = event.clientX - dragStartMouse.x;
    const dy = event.clientY - dragStartMouse.y;
    const newX = dragStartLayout.x + dx / UNIT_TO_PX;
    const newY = dragStartLayout.y + dy / UNIT_TO_PX;
    setPreviewLayout({
      areaId: draggingAreaId,
      layout: {
        x: newX,
        y: newY,
        orientationDeg: dragStartLayout.orientationDeg ?? 0,
        stacking: dragStartLayout.stacking ?? 'horizontal',
      },
    });
  };

  const finishDrag = async (event: React.MouseEvent<HTMLDivElement>) => {
    if (!draggingAreaId || !dragStartMouse || !dragStartLayout) return;
    event.preventDefault();
    const dx = event.clientX - dragStartMouse.x;
    const dy = event.clientY - dragStartMouse.y;
    const finalX = dragStartLayout.x + dx / UNIT_TO_PX;
    const finalY = dragStartLayout.y + dy / UNIT_TO_PX;

    try {
      await repo.updateAreaLayout(draggingAreaId, {
        x: finalX,
        y: finalY,
        orientationDeg: dragStartLayout.orientationDeg ?? 0,
        stacking: dragStartLayout.stacking ?? 'horizontal',
      });
    } finally {
      setDraggingAreaId(null);
      setDragStartMouse(null);
      setDragStartLayout(null);
      setPreviewLayout(null);
    }
  };

  const areaDimensions = useMemo(() => {
    const dims = new Map<string, { widthPx: number; heightPx: number }>();
    if (!areas) return dims;

    const bedsByArea = new Map<string, NonNullable<typeof beds>[number][]>();
    (beds ?? []).forEach((bed) => {
      const areaId = bed.areaId ?? null;
      if (!areaId) return;
      const list = bedsByArea.get(areaId) ?? [];
      list.push(bed);
      bedsByArea.set(areaId, list);
    });

    areas.forEach((area) => {
      const list = bedsByArea.get(area.id) ?? [];
      if (list.length === 0) {
        dims.set(area.id, {
          widthPx: MIN_AREA_WIDTH_FT * UNIT_TO_PX,
          heightPx: MIN_AREA_HEIGHT_FT * UNIT_TO_PX,
        });
        return;
      }

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;

      list.forEach((bed) => {
        const origin = bed.origin ?? { x: 0, y: 0 };
        minX = Math.min(minX, origin.x);
        maxX = Math.max(maxX, origin.x + bed.widthFt);
        minY = Math.min(minY, origin.y);
        maxY = Math.max(maxY, origin.y + bed.lengthFt);
      });

      let widthFt = Math.max(MIN_AREA_WIDTH_FT, maxX - minX + AREA_PADDING_FT * 2);
      let heightFt = Math.max(MIN_AREA_HEIGHT_FT, maxY - minY + AREA_PADDING_FT * 2);

      const layout =
        previewLayout && previewLayout.areaId === area.id
          ? previewLayout.layout
          : (area.layout as { stacking?: Stacking } | undefined);
      const stacking = (layout?.stacking as Stacking | undefined) ?? 'horizontal';
      if (stacking === 'vertical') {
        [widthFt, heightFt] = [heightFt, widthFt];
      }
      dims.set(area.id, { widthPx: widthFt * UNIT_TO_PX, heightPx: heightFt * UNIT_TO_PX });
    });

    return dims;
  }, [areas, beds, previewLayout]);

  const activeArea = areas?.find((a) => a.id === activeAreaId) ?? null;

  useEffect(() => {
    if (activeArea) {
      const layout = resolveLayout(activeArea);
      setAngleInput(layout.orientationDeg ?? 0);
      setStackingInput((layout.stacking as Stacking) ?? 'horizontal');
    }
  }, [activeAreaId, activeArea, previewLayout]);

  const handleAngleChange = (nextAngle: number) => {
    if (!activeArea) return;
    const layout = resolveLayout(activeArea);
    setAngleInput(nextAngle);
    setPreviewLayout({ areaId: activeArea.id, layout: { ...layout, orientationDeg: nextAngle } });
  };

  const commitAngle = async () => {
    if (!activeArea) return;
    const layout = resolveLayout(activeArea);
    const nextLayout = { ...layout, orientationDeg: angleInput };
    await repo.updateAreaLayout(activeArea.id, nextLayout);
  };

  const commitStacking = async (next: Stacking) => {
    if (!activeArea) return;
    const layout = resolveLayout(activeArea);
    const nextLayout = { ...layout, stacking: next };
    setStackingInput(next);
    setPreviewLayout({ areaId: activeArea.id, layout: nextLayout });
    await repo.updateAreaLayout(activeArea.id, nextLayout);
  };

  const canvasContent = useMemo(() => {
    if (areas === undefined) {
      return <p className="p-4 text-xs text-slate-500">Loading areas...</p>;
    }

    if (!areas || areas.length === 0) {
      return <p className="p-4 text-xs text-slate-500">No areas yet. Add one to start laying out.</p>;
    }

    return areas.map((area) => {
      const layout = resolveLayout(area);
      const left = layout.x * UNIT_TO_PX;
      const top = layout.y * UNIT_TO_PX;
      const orientationDeg = layout.orientationDeg ?? 0;
      const isActive = area.id === activeAreaId;
      const isDragging = area.id === draggingAreaId;
      const bedCount = beds?.filter((b) => b.areaId === area.id).length ?? 0;
      const stacking = (layout.stacking as Stacking | undefined) ?? 'horizontal';
      const dim = areaDimensions.get(area.id);
      const width = dim?.widthPx ?? MIN_AREA_WIDTH_FT * UNIT_TO_PX;
      const height = dim?.heightPx ?? MIN_AREA_HEIGHT_FT * UNIT_TO_PX;
      const areaStyle = getAreaStyle(area.id);

      return (
        <div
          key={area.id}
          className={`absolute flex items-center justify-center rounded border text-xs shadow-sm transition-colors ${
            isActive ? `${areaStyle.border} ${areaStyle.bg}` : `${areaStyle.border} bg-white`
          } ${isDragging ? 'opacity-80' : ''}`}
          style={{
            left,
            top,
            width,
            height,
            transform: `rotate(${orientationDeg}deg)`,
            transformOrigin: 'top left',
            cursor: isActive ? 'grab' : 'pointer',
          }}
            onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
              onActiveAreaChange(area.id);
              setDraggingAreaId(area.id);
            setDragStartMouse({ x: e.clientX, y: e.clientY });
            setDragStartLayout(layout);
              setPreviewLayout({ areaId: area.id, layout });
          }}
        >
          <span className={`px-2 text-center leading-tight font-semibold ${areaStyle.text}`}>{area.name}</span>
          <div className="pointer-events-none absolute bottom-1 right-1 rounded bg-white/85 px-1 text-[10px] text-gray-700">
            {bedCount} beds
          </div>
          <div
            className={`pointer-events-none absolute top-1 right-1 rounded px-1 text-[10px] font-semibold capitalize shadow-sm ${areaStyle.badge}`}
          >
            {stacking}
          </div>
        </div>
      );
    });
  }, [areas, activeAreaId, draggingAreaId, onActiveAreaChange, previewLayout, beds, areaDimensions]);

  return (
    <div className="flex h-full flex-col rounded border border-gray-300 bg-gray-50">
      <div className="flex items-center gap-3 border-b border-gray-200 px-3 py-2 text-sm font-semibold text-slate-800">
        <span>Layout</span>
        {activeArea && (
          <div className="flex flex-wrap items-center gap-4 text-xs font-normal text-slate-700">
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wide text-slate-500">Angle</span>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={angleInput}
                onChange={(e) => handleAngleChange(Number(e.target.value))}
                onMouseUp={commitAngle}
                onTouchEnd={commitAngle}
              />
              <span className="w-10 text-right text-[11px] tabular-nums">{Math.round(angleInput)}°</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] uppercase tracking-wide text-slate-500">Stacking</span>
              <div className="inline-flex rounded border border-slate-200 bg-white shadow-sm">
                <button
                  type="button"
                  className={`px-2 py-1 text-[11px] font-semibold ${
                    stackingInput === 'horizontal'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                  onClick={() => commitStacking('horizontal')}
                >
                  Horizontal
                </button>
                <button
                  type="button"
                  className={`px-2 py-1 text-[11px] font-semibold ${
                    stackingInput === 'vertical' ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                  onClick={() => commitStacking('vertical')}
                >
                  Vertical
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="relative flex-1 overflow-auto" onMouseMove={handleMouseMove} onMouseUp={finishDrag} onMouseLeave={finishDrag}>
        <div className="relative" style={{ width: 1000, height: 800 }}>
          {canvasContent}
        </div>
      </div>
    </div>
  );
}
