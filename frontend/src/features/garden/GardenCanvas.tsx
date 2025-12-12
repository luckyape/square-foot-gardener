import { useCallback, useMemo, useRef, useState, useEffect } from 'react';
import {
  TransformWrapper,
  TransformComponent,
  useControls,
  type ReactZoomPanPinchRef,
} from 'react-zoom-pan-pinch';
import { CropPicker } from '../crops/CropPicker';
import { getAreaStyle } from './areaStyles';
import { getStatusStyle, getEdgeBorders, getGroupedBorderStyle, getInsideElbows, type PlacementStatus } from './statusStyles';
import { repo } from '../../offline/repo';
import { useRepoQuery } from '../../offline/useRepoQuery';

interface GardenCanvasProps {
  gardenId: string;
}

// Square foot = 44px for good touch targets while maximizing space
const SQUARE_SIZE_PX = 44;
const BED_GAP_PX = 8;
const MIN_AREA_WIDTH_FT = 6;
const MIN_AREA_HEIGHT_FT = 4;
const AREA_PADDING_FT = 1.5;

// Zoom thresholds
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 3;
// Zoom levels are calculated dynamically based on:
// - Garden fit (initial)
// - Area fit (tap 1)
// - Bed fit (tap 2 = edit mode)

// Controls overlay component (uses context from TransformWrapper)
function ZoomControls({
  editMode,
  onFitView,
}: {
  editMode: boolean;
  onFitView: () => void;
}) {
  const { zoomIn, zoomOut } = useControls();

  return (
    <div className="absolute left-2 top-2 z-20 flex flex-col gap-1">
      {/* Mode indicator */}
      <div
        className={`rounded-lg px-2 py-1.5 text-xs font-bold shadow-md text-center ${
          editMode
            ? 'bg-green-600 text-white'
            : 'bg-white/95 text-slate-700 border border-slate-300'
        }`}
        role="status"
        aria-live="polite"
      >
        {editMode ? '✏️ Edit' : '🌱 Garden'}
      </div>

      {/* Compact zoom controls */}
      <div className="flex flex-col rounded-lg border border-slate-300 bg-white/95 shadow-md overflow-hidden backdrop-blur-sm">
        <button
          type="button"
          onClick={() => zoomIn(0.3)}
          className="flex h-10 w-10 items-center justify-center text-xl font-bold text-slate-700 active:bg-slate-200"
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => zoomOut(0.3)}
          className="flex h-10 w-10 items-center justify-center border-t border-slate-200 text-xl font-bold text-slate-700 active:bg-slate-200"
          aria-label="Zoom out"
        >
          −
        </button>
      </div>

      {/* Fit to garden view */}
      <button
        type="button"
        onClick={onFitView}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white/95 text-sm shadow-md active:bg-slate-200 backdrop-blur-sm"
        aria-label="Fit garden to view"
      >
        ⊡
      </button>
    </div>
  );
}

export function GardenCanvas({ gardenId }: GardenCanvasProps) {
  const { data: beds } = useRepoQuery(() => repo.listBeds(gardenId), [gardenId]);
  const { data: placements } = useRepoQuery(() => repo.listPlacements(gardenId), [gardenId]);
  const { data: crops } = useRepoQuery(() => repo.listCrops(), []);
  const { data: areas } = useRepoQuery(() => repo.listAreas(gardenId), [gardenId]);

  const [scale, setScale] = useState(1);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<{
    bedId: string;
    row: number;
    col: number;
  } | null>(null);
  type SelectedCell = { bedId: string; row: number; col: number };
  const [pendingBulkSelection, setPendingBulkSelection] = useState<SelectedCell[] | null>(null);
  const [dragPath, setDragPath] = useState<SelectedCell[]>([]);
  const [dragBedId, setDragBedId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const dragPointerId = useRef<number | null>(null);
  const dragPathRef = useRef<SelectedCell[]>([]);
  const [selectionMode, setSelectionMode] = useState<'empty' | 'filled' | null>(null);
  const [actionsPanelOpen, setActionsPanelOpen] = useState(false);

  const transformRef = useRef<ReactZoomPanPinchRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hasInitialized = useRef(false);
  
  // Edit mode when zoomed in enough
  const editMode = scale >= 1.0;

  const cropById = useMemo(() => {
    return new Map((crops ?? []).map((crop) => [crop.id, crop]));
  }, [crops]);

  const areaById = useMemo(() => {
    type AreaDoc = NonNullable<typeof areas>[number];
    return new Map<string, AreaDoc>((areas ?? []).map((area) => [area.id, area]));
  }, [areas]);

  type PlacementDoc = NonNullable<typeof placements>[number];
  type BedDoc = NonNullable<typeof beds>[number];

  const placementsByBed = useMemo(() => {
    const grouped = new Map<string, Map<string, PlacementDoc>>();
    (placements ?? []).forEach((placement) => {
      const key = `${placement.squareRow}:${placement.squareCol}`;
      const bedMap = grouped.get(placement.bedId) ?? new Map();
      bedMap.set(key, placement);
      grouped.set(placement.bedId, bedMap);
    });
    return grouped;
  }, [placements]);

  const bedById = useMemo(() => {
    return new Map<string, BedDoc>((beds ?? []).map((bed) => [bed.id, bed] as [string, BedDoc]));
  }, [beds]);

  const bedsByArea = useMemo(() => {
    const map = new Map<string, BedDoc[]>();
    (beds ?? []).forEach((bed) => {
      const areaId = bed.areaId as string | null;
      if (!areaId) return;
      const list = map.get(areaId) ?? [];
      list.push(bed);
      map.set(areaId, list);
    });
    return map;
  }, [beds]);

  // Compute canvas dimensions - needed for fitToView
  const getCanvasDimensions = useCallback(() => {
    if (!beds || beds.length === 0 || !areas) return { width: 800, height: 600 };

    const bedBoxes = beds.map((bed) => {
      const local = bed.origin ?? { x: 0, y: 0 };
      const area = bed.areaId ? areaById.get(bed.areaId as string) : null;
      const anchor = area?.layout ?? { x: 0, y: 0, orientationDeg: 0 };
      const angleDeg = area ? anchor.orientationDeg ?? 0 : 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);

      const cornersLocal = [
        { x: local.x, y: local.y },
        { x: local.x + bed.widthFt, y: local.y },
        { x: local.x + bed.widthFt, y: local.y + bed.lengthFt },
        { x: local.x, y: local.y + bed.lengthFt },
      ];

      const cornersGlobal = cornersLocal.map((c) => {
        if (!area) return { x: c.x, y: c.y };
        return {
          x: anchor.x + c.x * cos - c.y * sin,
          y: anchor.y + c.x * sin + c.y * cos,
        };
      });

      return {
        minXFt: Math.min(...cornersGlobal.map((c) => c.x)),
        maxXFt: Math.max(...cornersGlobal.map((c) => c.x)),
        minYFt: Math.min(...cornersGlobal.map((c) => c.y)),
        maxYFt: Math.max(...cornersGlobal.map((c) => c.y)),
      };
    });

    const areaOverlays = (areas ?? []).map((area) => {
      const layout = area.layout ?? { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' };
      const stacking = (layout.stacking as 'horizontal' | 'vertical' | undefined) ?? 'horizontal';
      const anchor = { x: layout.x ?? 0, y: layout.y ?? 0 };
      const angleDeg = layout.orientationDeg ?? 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);

      const areaBeds = bedsByArea.get(area.id) ?? [];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

      areaBeds.forEach((bed) => {
        const origin = bed.origin ?? { x: 0, y: 0 };
        minX = Math.min(minX, origin.x);
        maxX = Math.max(maxX, origin.x + bed.widthFt);
        minY = Math.min(minY, origin.y);
        maxY = Math.max(maxY, origin.y + bed.lengthFt);
      });

      if (!areaBeds.length) {
        minX = 0; maxX = MIN_AREA_WIDTH_FT; minY = 0; maxY = MIN_AREA_HEIGHT_FT;
      }

      let widthFt = Math.max(MIN_AREA_WIDTH_FT, maxX - minX + AREA_PADDING_FT * 2);
      let heightFt = Math.max(MIN_AREA_HEIGHT_FT, maxY - minY + AREA_PADDING_FT * 2);
      if (stacking === 'vertical') [widthFt, heightFt] = [heightFt, widthFt];

      const cornersGlobal = [
        { x: anchor.x, y: anchor.y },
        { x: anchor.x + widthFt * cos, y: anchor.y + widthFt * sin },
        { x: anchor.x + widthFt * cos - heightFt * sin, y: anchor.y + widthFt * sin + heightFt * cos },
        { x: anchor.x - heightFt * sin, y: anchor.y + heightFt * cos },
      ];

      return {
        minXFt: Math.min(...cornersGlobal.map((c) => c.x)),
        maxXFt: Math.max(...cornersGlobal.map((c) => c.x)),
        minYFt: Math.min(...cornersGlobal.map((c) => c.y)),
        maxYFt: Math.max(...cornersGlobal.map((c) => c.y)),
      };
    });

    const allBoxes = [...bedBoxes, ...areaOverlays];
    const minLeft = Math.min(...allBoxes.map((b) => b.minXFt)) * SQUARE_SIZE_PX;
    const minTop = Math.min(...allBoxes.map((b) => b.minYFt)) * SQUARE_SIZE_PX;
    const maxRight = Math.max(...allBoxes.map((b) => b.maxXFt)) * SQUARE_SIZE_PX;
    const maxBottom = Math.max(...allBoxes.map((b) => b.maxYFt)) * SQUARE_SIZE_PX;

    return {
      width: maxRight - minLeft + BED_GAP_PX * 2,
      height: maxBottom - minTop + BED_GAP_PX * 2,
    };
  }, [beds, areas, areaById, bedsByArea]);

  // Keyboard navigation for accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!transformRef.current) return;
      const { zoomIn, zoomOut } = transformRef.current;

      switch (e.key) {
        case '+':
        case '=':
          e.preventDefault();
          zoomIn(0.3);
          break;
        case '-':
        case '_':
          e.preventDefault();
          zoomOut(0.3);
          break;
        case '0':
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            transformRef.current.resetTransform();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fit garden to container view
  const fitToView = useCallback(() => {
    if (!transformRef.current || !containerRef.current) return;
    const container = containerRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    const dims = getCanvasDimensions();

    // Add padding (8% of container size on each side)
    const padding = Math.min(containerWidth, containerHeight) * 0.08;
    const availableWidth = containerWidth - padding * 2;
    const availableHeight = containerHeight - padding * 2;

    // Calculate scale to fit content
    const fitScale = Math.min(
      availableWidth / dims.width,
      availableHeight / dims.height
    );

    // Ensure squares are at least somewhat visible (minimum ~20px per square)
    // SQUARE_SIZE_PX is 44, so min scale of 0.5 gives ~22px squares
    const minReadableScale = 0.5;
    
    // Cap max initial zoom so small gardens don't appear overly zoomed
    const maxInitialScale = 1.2;
    
    const clampedScale = Math.max(minReadableScale, Math.min(fitScale, maxInitialScale));

    // Center the content
    const scaledWidth = dims.width * clampedScale;
    const scaledHeight = dims.height * clampedScale;
    const offsetX = (containerWidth - scaledWidth) / 2;
    const offsetY = (containerHeight - scaledHeight) / 2;

    transformRef.current.setTransform(offsetX, offsetY, clampedScale);
  }, [getCanvasDimensions]);

  // Zoom to fit a specific rectangle (in canvas pixels)
  const zoomToRect = useCallback((rectPx: { x: number; y: number; width: number; height: number }) => {
    if (!transformRef.current || !containerRef.current) return;
    
    const container = containerRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    // Calculate scale to fit the rect with some padding
    const padding = 20;
    const targetScale = Math.min(
      (containerWidth - padding * 2) / rectPx.width,
      (containerHeight - padding * 2) / rectPx.height,
      MAX_ZOOM
    );
    
    // Center the rect in the container
    const scaledWidth = rectPx.width * targetScale;
    const scaledHeight = rectPx.height * targetScale;
    const offsetX = (containerWidth - scaledWidth) / 2 - rectPx.x * targetScale;
    const offsetY = (containerHeight - scaledHeight) / 2 - rectPx.y * targetScale;
    
    transformRef.current.setTransform(offsetX, offsetY, targetScale, 300, 'easeOut');
  }, []);

  // Compute bedBoxes as useMemo (before early returns)
  const bedBoxes = useMemo(() => {
    if (!beds || !areas) return [];
    return beds.map((bed) => {
      const local = bed.origin ?? { x: 0, y: 0 };
      const area = bed.areaId ? areaById.get(bed.areaId as string) : null;
      const anchor = area?.layout ?? { x: 0, y: 0, orientationDeg: 0 };
      const angleDeg = area ? anchor.orientationDeg ?? 0 : 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);

      const cornersLocal = [
        { x: local.x, y: local.y },
        { x: local.x + bed.widthFt, y: local.y },
        { x: local.x + bed.widthFt, y: local.y + bed.lengthFt },
        { x: local.x, y: local.y + bed.lengthFt },
      ];

      const cornersGlobal = cornersLocal.map((c) => {
        if (!area) return { x: c.x, y: c.y };
        return {
          x: anchor.x + c.x * cos - c.y * sin,
          y: anchor.y + c.x * sin + c.y * cos,
        };
      });

      return {
        ...bed,
        local,
        anchor,
        angleDeg,
        cornersGlobal,
        minXFt: Math.min(...cornersGlobal.map((c) => c.x)),
        maxXFt: Math.max(...cornersGlobal.map((c) => c.x)),
        minYFt: Math.min(...cornersGlobal.map((c) => c.y)),
        maxYFt: Math.max(...cornersGlobal.map((c) => c.y)),
      };
    });
  }, [beds, areas, areaById]);

  // Compute areaOverlays as useMemo (before early returns)
  const areaOverlays = useMemo(() => {
    if (!areas) return [];
    return areas.map((area) => {
      const layout = area.layout ?? { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' };
      const stacking = (layout.stacking as 'horizontal' | 'vertical' | undefined) ?? 'horizontal';
      const anchor = { x: layout.x ?? 0, y: layout.y ?? 0 };
      const angleDeg = layout.orientationDeg ?? 0;
      const angleRad = (angleDeg * Math.PI) / 180;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);

      const areaBeds = bedsByArea.get(area.id) ?? [];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

      areaBeds.forEach((bed) => {
        const origin = bed.origin ?? { x: 0, y: 0 };
        minX = Math.min(minX, origin.x);
        maxX = Math.max(maxX, origin.x + bed.widthFt);
        minY = Math.min(minY, origin.y);
        maxY = Math.max(maxY, origin.y + bed.lengthFt);
      });

      if (!areaBeds.length) {
        minX = 0; maxX = MIN_AREA_WIDTH_FT; minY = 0; maxY = MIN_AREA_HEIGHT_FT;
      }

      let widthFt = Math.max(MIN_AREA_WIDTH_FT, maxX - minX + AREA_PADDING_FT * 2);
      let heightFt = Math.max(MIN_AREA_HEIGHT_FT, maxY - minY + AREA_PADDING_FT * 2);
      if (stacking === 'vertical') [widthFt, heightFt] = [heightFt, widthFt];

      const cornersGlobal = [
        { x: anchor.x, y: anchor.y },
        { x: anchor.x + widthFt * cos, y: anchor.y + widthFt * sin },
        { x: anchor.x + widthFt * cos - heightFt * sin, y: anchor.y + widthFt * sin + heightFt * cos },
        { x: anchor.x - heightFt * sin, y: anchor.y + heightFt * cos },
      ];

      return {
        id: area.id,
        name: area.name,
        anchor,
        widthFt,
        heightFt,
        angleDeg,
        minXFt: Math.min(...cornersGlobal.map((c) => c.x)),
        maxXFt: Math.max(...cornersGlobal.map((c) => c.x)),
        minYFt: Math.min(...cornersGlobal.map((c) => c.y)),
        maxYFt: Math.max(...cornersGlobal.map((c) => c.y)),
        areaStyle: getAreaStyle(area.id),
      };
    });
  }, [areas, bedsByArea]);

  // Compute canvas bounds as useMemo (before early returns)
  const canvasBounds = useMemo(() => {
    if (bedBoxes.length === 0 && areaOverlays.length === 0) {
      return { minLeft: 0, minTop: 0, maxRight: 800, maxBottom: 600, canvasWidth: 800, canvasHeight: 600 };
    }
    const minLeftFt = Math.min(
      ...bedBoxes.map((b) => b.minXFt),
      ...areaOverlays.map((a) => a.minXFt)
    );
    const minTopFt = Math.min(
      ...bedBoxes.map((b) => b.minYFt),
      ...areaOverlays.map((a) => a.minYFt)
    );
    const maxRightFt = Math.max(
      ...bedBoxes.map((b) => b.maxXFt),
      ...areaOverlays.map((a) => a.maxXFt)
    );
    const maxBottomFt = Math.max(
      ...bedBoxes.map((b) => b.maxYFt),
      ...areaOverlays.map((a) => a.maxYFt)
    );

    const minLeft = minLeftFt * SQUARE_SIZE_PX;
    const minTop = minTopFt * SQUARE_SIZE_PX;
    const maxRight = maxRightFt * SQUARE_SIZE_PX;
    const maxBottom = maxBottomFt * SQUARE_SIZE_PX;

    return {
      minLeft,
      minTop,
      maxRight,
      maxBottom,
      canvasWidth: maxRight - minLeft + BED_GAP_PX * 2,
      canvasHeight: maxBottom - minTop + BED_GAP_PX * 2,
    };
  }, [bedBoxes, areaOverlays]);

  const { minLeft, minTop, canvasWidth, canvasHeight } = canvasBounds;

  // Zoom to fit a specific area
  const zoomToArea = useCallback((areaId: string) => {
    const areaData = areaOverlays.find(a => a.id === areaId);
    if (!areaData) return;
    
    const x = areaData.anchor.x * SQUARE_SIZE_PX - minLeft + BED_GAP_PX;
    const y = areaData.anchor.y * SQUARE_SIZE_PX - minTop + BED_GAP_PX;
    const width = areaData.widthFt * SQUARE_SIZE_PX;
    const height = areaData.heightFt * SQUARE_SIZE_PX;
    
    zoomToRect({ x, y, width, height });
  }, [areaOverlays, minLeft, minTop, zoomToRect]);

  // Handle taps on beds - zoom to area if not in edit mode
  const handleBedClick = useCallback((bedId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    
    if (!editMode) {
      // Zoom to the bed's area
      const bed = bedById.get(bedId);
      if (bed?.areaId) {
        zoomToArea(bed.areaId as string);
      }
    }
    // In edit mode, clicks pass through to cells
  }, [editMode, bedById, zoomToArea]);

  const applySingleSquare = useCallback(
    async (bedId: string, row: number, col: number) => {
      const bed = bedById.get(bedId);
      if (!bed) return;

      const placementMap = placementsByBed.get(bedId);
      const existing = placementMap?.get(`${row}:${col}`);

      if (existing) {
        setPendingBulkSelection([{ bedId, row, col }]);
        setSelectionMode('filled');
        setActionsPanelOpen(true);
        return;
      }

      setSelectedSquare({ bedId, row, col });
      setPickerOpen(true);
    },
    [bedById, placementsByBed, gardenId]
  );

  // Handle taps on squares - zoom to area when not editing
  const handleSquareClick = useCallback(
    (
      bedId: string,
      row: number,
      col: number,
      event: React.MouseEvent | React.TouchEvent
    ) => {
      event.stopPropagation();

      // If not in edit mode, zoom to the bed's area
      if (!editMode) {
        const bed = bedById.get(bedId);
        if (bed?.areaId) {
          zoomToArea(bed.areaId as string);
        }
      }
    },
    [editMode, bedById, zoomToArea]
  );

  const handleSquarePointerDown = useCallback(
    (bedId: string, row: number, col: number, event: React.PointerEvent) => {
      if (!editMode) return;

      event.preventDefault();
      event.stopPropagation();

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }

      dragPointerId.current = event.pointerId;
      setDragBedId(bedId);
      setDragPath([{ bedId, row, col }]);
      setDragActive(true);

      const placementMap = placementsByBed.get(bedId);
      const existing = placementMap?.get(`${row}:${col}`);
      setSelectionMode(existing ? 'filled' : 'empty');

      setPendingBulkSelection(null);
      setSelectedSquare(null);
      setPickerOpen(false);
      setActionsPanelOpen(false);
    },
    [editMode, placementsByBed]
  );

  const appendDragCell = useCallback(
    (cell: SelectedCell) => {
      setDragPath((prev) => {
        if (prev.some((c) => c.bedId === cell.bedId && c.row === cell.row && c.col === cell.col)) {
          return prev;
        }
        return [...prev, cell];
      });
    },
    []
  );

  const finalizeDragSelection = useCallback(() => {
    const cells = dragPathRef.current;
    dragPathRef.current = [];
    dragPointerId.current = null;
    setDragActive(false);
    setDragBedId(null);
    setDragPath([]);

    if (cells.length === 0) return;
    const firstCell = cells[0];
    const placementMap = placementsByBed.get(firstCell.bedId);
    const hasPlacement = placementMap?.has(`${firstCell.row}:${firstCell.col}`);
    const mode = selectionMode ?? (hasPlacement ? 'filled' : 'empty');

    if (mode === 'empty') {
      if (cells.length === 1) {
        applySingleSquare(firstCell.bedId, firstCell.row, firstCell.col);
        return;
      }
      setPendingBulkSelection(cells);
      setPickerOpen(true);
      return;
    }

    // Filled mode: open actions panel for the selected placements
    setPendingBulkSelection(cells);
    setActionsPanelOpen(true);
  }, [applySingleSquare, placementsByBed, selectionMode]);

  useEffect(() => {
    dragPathRef.current = dragPath;
  }, [dragPath]);

  useEffect(() => {
    if (!dragActive) return;

    const handleMove = (event: PointerEvent) => {
      if (dragPointerId.current !== null && event.pointerId !== dragPointerId.current) return;
      const el = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
      if (!el) return;

      const cellEl = el.closest('[data-cell-key]') as HTMLElement | null;
      if (!cellEl) return;

      const bedIdAttr = cellEl.getAttribute('data-bed-id');
      const rowAttr = cellEl.getAttribute('data-row');
      const colAttr = cellEl.getAttribute('data-col');
      if (!bedIdAttr || rowAttr === null || colAttr === null) return;
      if (dragBedId && bedIdAttr !== dragBedId) return;

      // Enforce selection mode: only accept cells matching initial state
      const placementMap = placementsByBed.get(bedIdAttr);
      const hasPlacement = placementMap?.has(`${rowAttr}:${colAttr}`);
      if (selectionMode === 'empty' && hasPlacement) return;
      if (selectionMode === 'filled' && !hasPlacement) return;

      const rowNum = Number(rowAttr);
      const colNum = Number(colAttr);
      appendDragCell({ bedId: bedIdAttr, row: rowNum, col: colNum });
    };

    const handleUp = (event: PointerEvent) => {
      if (dragPointerId.current !== null && event.pointerId !== dragPointerId.current) return;
      finalizeDragSelection();
    };

    const handleCancel = (event: PointerEvent) => {
      if (dragPointerId.current !== null && event.pointerId !== dragPointerId.current) return;
      finalizeDragSelection();
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    window.addEventListener('pointercancel', handleCancel, { passive: true });

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [dragActive, dragBedId, appendDragCell, finalizeDragSelection, placementsByBed, selectionMode]);

  const activeSelectionKeys = useMemo(() => {
    const cells = dragActive ? dragPath : pendingBulkSelection ?? [];
    return new Set(cells.map((cell) => `${cell.bedId}:${cell.row}:${cell.col}`));
  }, [dragActive, dragPath, pendingBulkSelection]);

  const selectedPlacements = useMemo(() => {
    if (!pendingBulkSelection) return [] as PlacementDoc[];
    const list: PlacementDoc[] = [];
    pendingBulkSelection.forEach((cell) => {
      const placement = placementsByBed.get(cell.bedId)?.get(`${cell.row}:${cell.col}`);
      if (placement) list.push(placement);
    });
    return list;
  }, [pendingBulkSelection, placementsByBed]);

  const selectedCropNames = useMemo(() => {
    const names = new Set<string>();
    selectedPlacements.forEach((p) => {
      const crop = cropById.get(p.cropId);
      if (crop?.commonName) names.add(crop.commonName);
    });
    return Array.from(names);
  }, [selectedPlacements, cropById]);

  const clearSelectedPlacements = useCallback(async () => {
    if (!pendingBulkSelection || pendingBulkSelection.length === 0) return;
    await repo.removePlacements(pendingBulkSelection);
    setActionsPanelOpen(false);
    setPendingBulkSelection(null);
    setSelectionMode(null);
  }, [pendingBulkSelection]);

  const updateSelectedStatus = useCallback(
    async (status: PlacementStatus) => {
      if (!pendingBulkSelection || pendingBulkSelection.length === 0) return;
      await repo.updatePlacementsStatus(pendingBulkSelection, status);
      setActionsPanelOpen(false);
      setPendingBulkSelection(null);
      setSelectionMode(null);
    },
    [pendingBulkSelection]
  );

  // Auto-fit on initial load - call fitToView after TransformWrapper is ready
  useEffect(() => {
    if (hasInitialized.current) return;
    if (!beds || beds.length === 0 || !containerRef.current) return;
    
    // Double rAF ensures TransformWrapper has fully initialized its ref methods
    const rafId = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fitToView();
        hasInitialized.current = true;
      });
    });
    
    return () => cancelAnimationFrame(rafId);
  }, [beds, fitToView]);

  if (!beds || !placements || !crops || !areas) {
    return (
      <div className="flex h-full items-center justify-center text-lg font-semibold text-slate-800">
        Loading garden…
      </div>
    );
  }

  if (beds.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-lg font-semibold text-slate-800">
        No beds to display.
      </div>
    );
  }

  const applyPlacement = async (cropId: string) => {
    if (pendingBulkSelection && pendingBulkSelection.length > 0) {
      const payload = pendingBulkSelection
        .map((cell) => {
          const bed = bedById.get(cell.bedId);
          if (!bed) return null;
          return {
            bedId: bed.id,
            gardenId: bed.gardenId,
            areaId: bed.areaId,
            row: cell.row,
            col: cell.col,
            cropId,
          };
        })
        .filter(Boolean) as Array<{ bedId: string; gardenId: string; areaId?: string; row: number; col: number; cropId: string }>;

      if (payload.length === 0) return;
      await repo.applyPlacements(
        payload.map((item) => ({
          bedId: item.bedId,
          gardenId: item.gardenId,
          areaId: item.areaId,
          row: item.row,
          col: item.col,
          cropId: item.cropId,
          status: 'planned',
        }))
      );
      setPickerOpen(false);
      setPendingBulkSelection(null);
      setDragPath([]);
      dragPathRef.current = [];
      setDragActive(false);
      setDragBedId(null);
      dragPointerId.current = null;
      setSelectionMode(null);
      return;
    }

    if (!selectedSquare) return;
    const bed = bedById.get(selectedSquare.bedId);
    if (!bed) return;

    await repo.togglePlacement({
      bedId: bed.id,
      gardenId: bed.gardenId,
      areaId: bed.areaId,
      row: selectedSquare.row,
      col: selectedSquare.col,
      cropId,
      status: 'planned',
    });
    setPickerOpen(false);
    setSelectedSquare(null);
    setSelectionMode(null);
  };

  const closePicker = () => {
    setPickerOpen(false);
    setSelectedSquare(null);
    setPendingBulkSelection(null);
    setDragPath([]);
    dragPathRef.current = [];
    setDragActive(false);
    setDragBedId(null);
    dragPointerId.current = null;
    setSelectionMode(null);
  };

  return (
    <div className="relative h-full w-full" ref={containerRef}>
      {/* Full-bleed map canvas */}
      <div className="absolute inset-0 bg-slate-100">
        <TransformWrapper
          ref={transformRef}
          initialScale={1}
          minScale={MIN_ZOOM}
          maxScale={MAX_ZOOM}
          centerOnInit={true}
          limitToBounds={false}
          panning={{
            disabled: dragActive,
            velocityDisabled: false,
          }}
          pinch={{ disabled: dragActive }}
          doubleClick={{
            disabled: editMode,
            mode: 'zoomIn',
            step: 0.5,
          }}
          wheel={{ disabled: false, step: 0.1 }}
          onTransformed={(ref) => {
            setScale(ref.state.scale);
          }}
        >
          <>
            {/* Floating controls */}
            <ZoomControls editMode={editMode} onFitView={fitToView} />

              <TransformComponent
                wrapperStyle={{
                  width: '100%',
                  height: '100%',
                }}
                contentStyle={{
                  width: canvasWidth,
                  height: canvasHeight,
                }}
              >
                {/* Garden content */}
                <div
                  className="relative"
                  style={{
                    width: canvasWidth,
                    height: canvasHeight,
                    // In edit mode, disable pointer-events on the container so taps go to children
                    touchAction: editMode ? 'none' : 'pan-x pan-y pinch-zoom',
                  }}
                >
                  {/* Area overlays - subtle background zones */}
                  {areaOverlays.map((area) => {
                    const leftPx = area.anchor.x * SQUARE_SIZE_PX - minLeft + BED_GAP_PX;
                    const topPx = area.anchor.y * SQUARE_SIZE_PX - minTop + BED_GAP_PX;
                    const widthPx = area.widthFt * SQUARE_SIZE_PX;
                    const heightPx = area.heightFt * SQUARE_SIZE_PX;
                    return (
                      <div
                        key={`overlay-${area.id}`}
                        className={`pointer-events-none absolute rounded ${area.areaStyle.bg} opacity-30`}
                        style={{
                          left: leftPx,
                          top: topPx,
                          width: widthPx,
                          height: heightPx,
                          transform: `rotate(${area.angleDeg}deg)`,
                          transformOrigin: '0 0',
                          zIndex: 0,
                        }}
                      />
                    );
                  })}

                  {/* Beds */}
                  {bedBoxes.map((bed) => {
                    const placementMap = placementsByBed.get(bed.id) ?? new Map();
                    const area = bed.areaId ? areaById.get(bed.areaId as string) : null;
                    const areaStyle = getAreaStyle(bed.areaId);
                    const anchorLeftPx = bed.anchor.x * SQUARE_SIZE_PX - minLeft + BED_GAP_PX;
                    const anchorTopPx = bed.anchor.y * SQUARE_SIZE_PX - minTop + BED_GAP_PX;
                    const localLeftPx = bed.local.x * SQUARE_SIZE_PX;
                    const localTopPx = bed.local.y * SQUARE_SIZE_PX;
                    const widthPx = bed.widthFt * SQUARE_SIZE_PX;
                    const heightPx = bed.lengthFt * SQUARE_SIZE_PX;

                    return (
                      <div
                        key={bed.id}
                        className="absolute"
                        style={{
                          left: anchorLeftPx,
                          top: anchorTopPx,
                          width: 0,
                          height: 0,
                          transform: `rotate(${bed.angleDeg}deg)`,
                          transformOrigin: '0 0',
                        }}
                      >
                        <button
                          type="button"
                          className={`absolute rounded-lg border-2 ${areaStyle.border} ${areaStyle.bg} ${!editMode ? 'cursor-zoom-in' : ''}`}
                          style={{
                            left: localLeftPx,
                            top: localTopPx,
                            width: `${widthPx}px`,
                            height: `${heightPx}px`,
                          }}
                          onClick={(e) => handleBedClick(bed.id, e)}
                          aria-label={`${bed.name} bed. ${editMode ? 'Tap squares to plant.' : 'Tap to zoom in.'}`}
                        >
                          {/* Bed name - inline top-left */}
                          <div className="pointer-events-none absolute left-1 -top-4 z-10">
                            <span
                              className={`rounded px-1.5 py-0.5 text-xs font-bold shadow-sm ${areaStyle.badge} text-white`}
                            >
                              {bed.name}
                            </span>
                          </div>

                          {/* Grid of squares - tight spacing */}
                          <div
                            className="absolute inset-0 grid p-px"
                            style={{
                              gridTemplateColumns: `repeat(${bed.widthFt}, 1fr)`,
                              gridTemplateRows: `repeat(${bed.lengthFt}, 1fr)`,
                              gap: '1px',
                            }}
                          >
                            {Array.from({ length: bed.lengthFt }).map((_, row) =>
                              Array.from({ length: bed.widthFt }).map((_, col) => {
                                const placement = placementMap.get(`${row}:${col}`);
                                const crop = placement ? cropById.get(placement.cropId) : undefined;
                                const label = crop ? crop.commonName.slice(0, 3).toUpperCase() : '';
                                const cellKey = `${bed.id}:${row}:${col}`;
                                const isCellSelected = activeSelectionKeys.has(cellKey);

                                const statusStyle = placement ? getStatusStyle(placement.status) : null;
                                
                                // Get edge borders for grouped outline
                                const getStatusAt = (r: number, c: number) => {
                                  if (r < 0 || r >= bed.lengthFt || c < 0 || c >= bed.widthFt) return null;
                                  const p = placementMap.get(`${r}:${c}`);
                                  return p?.status ?? 'planned';
                                };
                                const cellStatus = placement ? (placement.status ?? 'planned') : null;
                                const edges = placement ? getEdgeBorders(getStatusAt, row, col, cellStatus) : null;
                                const elbows = placement ? getInsideElbows(getStatusAt, row, col, cellStatus) : null;
                                const borderStyle = edges && statusStyle 
                                  ? getGroupedBorderStyle(edges, statusStyle.borderColor, 3)
                                  : {};
                                const borderColor = statusStyle?.borderColor ?? '#94a3b8';

                                return (
                                  <button
                                    key={`${bed.id}-${row}-${col}`}
                                    className={`
                                      relative flex items-center justify-center
                                      text-xs font-bold transition-colors
                                      ${placement
                                        ? 'bg-green-500 text-white active:bg-green-600'
                                        : 'bg-amber-50 text-slate-400 active:bg-green-100 border border-amber-200 rounded-sm'
                                      }
                                      ${isCellSelected
                                        ? 'ring-2 ring-green-600 ring-offset-1 ring-offset-white'
                                        : editMode
                                          ? 'ring-1 ring-inset ring-green-600/30'
                                          : ''
                                      }
                                    `}
                                    style={placement ? borderStyle : undefined}
                                    data-cell-key={cellKey}
                                    data-bed-id={bed.id}
                                    data-row={row}
                                    data-col={col}
                                    onPointerDown={(e) => handleSquarePointerDown(bed.id, row, col, e)}
                                    onClick={(e) => handleSquareClick(bed.id, row, col, e)}
                                    aria-label={
                                      placement
                                        ? `${crop?.commonName ?? 'Planted'} at row ${row + 1}, column ${col + 1}. Tap to remove.`
                                        : `Empty square at row ${row + 1}, column ${col + 1}. Tap to plant.`
                                    }
                                  >
                                    {placement ? label : ''}
                                    {/* Inside elbow corner fills */}
                                    {elbows?.topLeft && (
                                      <span className="absolute -top-[3px] -left-[3px] w-[6px] h-[6px] rounded-br" style={{ backgroundColor: borderColor }} />
                                    )}
                                    {elbows?.topRight && (
                                      <span className="absolute -top-[3px] -right-[3px] w-[6px] h-[6px] rounded-bl" style={{ backgroundColor: borderColor }} />
                                    )}
                                    {elbows?.bottomLeft && (
                                      <span className="absolute -bottom-[3px] -left-[3px] w-[6px] h-[6px] rounded-tr" style={{ backgroundColor: borderColor }} />
                                    )}
                                    {elbows?.bottomRight && (
                                      <span className="absolute -bottom-[3px] -right-[3px] w-[6px] h-[6px] rounded-tl" style={{ backgroundColor: borderColor }} />
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </TransformComponent>
          </>
        </TransformWrapper>
      </div>

      {/* Crop picker modal */}
      {pickerOpen && (selectedSquare || (pendingBulkSelection && pendingBulkSelection.length > 0)) && (
        <CropPicker
          onSelect={async (cropId) => {
            await applyPlacement(cropId);
          }}
          onClose={closePicker}
        />
      )}

      {actionsPanelOpen && pendingBulkSelection && pendingBulkSelection.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20">
          <div className="w-full max-w-md rounded border border-slate-200 bg-white p-4 shadow-lg">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800">Selected planted cells</h2>
              <button
                type="button"
                className="text-xs text-slate-500 hover:text-slate-700"
                onClick={() => {
                  setActionsPanelOpen(false);
                  setPendingBulkSelection(null);
                  setSelectionMode(null);
                }}
              >
                Close
              </button>
            </div>

            <div className="mb-3 space-y-2 text-xs text-slate-700">
              <div className="flex items-center justify-between">
                <span>Cells selected</span>
                <span className="font-semibold">{pendingBulkSelection.length}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {selectedCropNames.length === 0 ? (
                  <span className="text-slate-500">Mixed crops</span>
                ) : (
                  selectedCropNames.map((name) => (
                    <span key={name} className="rounded bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
                      {name}
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="mb-3 space-y-1 text-xs text-slate-700">
              <span className="font-semibold text-slate-800">Update status</span>
              <div className="grid grid-cols-2 gap-2">
                {(['planned', 'planted', 'ready', 'harvested'] as PlacementStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    className="w-full rounded border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    onClick={async () => {
                      await updateSelectedStatus(status);
                    }}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                className="w-full rounded bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-200"
                onClick={async () => {
                  await clearSelectedPlacements();
                }}
              >
                Clear selected cells
              </button>
              <button
                type="button"
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                onClick={() => {
                  setActionsPanelOpen(false);
                  setPendingBulkSelection(null);
                  setSelectionMode(null);
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
