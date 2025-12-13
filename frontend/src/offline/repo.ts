import { convexAdapter } from './convexAdapter';
import { db, storage } from './storage';
import type {
  AreaRecord,
  BedRecord,
  CellLogRecord,
  CropRecord,
  CropTargetRecord,
  GardenRecord,
  PlacementRecord,
  TableRecord,
  TableName,
  OutboxItem,
} from './schema';

const now = () => Date.now();
const makeLocalId = (prefix: string) => {
  const rand = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${rand}`;
};

const normalizeGarden = (garden: any): GardenRecord => ({
  id: (garden?._id ?? garden?.id ?? makeLocalId('garden')) as string,
  name: garden?.name ?? 'Garden',
  ownerId: garden?.ownerId ?? 'local-owner',
  locationJson: garden?.location ? JSON.stringify(garden.location) : undefined,
  createdAt: garden?.createdAt ?? now(),
  updatedAt: garden?.updatedAt ?? now(),
});

const normalizeArea = (area: any): AreaRecord => ({
  id: (area?._id ?? area?.id ?? makeLocalId('area')) as string,
  gardenId: area?.gardenId ?? '',
  name: area?.name ?? 'Area',
  kind: area?.kind ?? 'field',
  layout: area?.layout,
  createdAt: area?.createdAt ?? now(),
  updatedAt: area?.updatedAt ?? now(),
});

const normalizeBed = (bed: any): BedRecord => ({
  id: (bed?._id ?? bed?.id ?? makeLocalId('bed')) as string,
  gardenId: bed?.gardenId ?? '',
  areaId: bed?.areaId ?? undefined,
  name: bed?.name ?? 'Bed',
  widthFt: bed?.widthFt ?? 4,
  lengthFt: bed?.lengthFt ?? 8,
  origin: bed?.origin,
  orientationDeg: bed?.orientationDeg ?? 0,
  createdAt: bed?.createdAt ?? now(),
  updatedAt: bed?.updatedAt ?? now(),
});

const normalizePlacement = (placement: any): PlacementRecord => ({
  id: (placement?._id ?? placement?.id ?? makeLocalId('placement')) as string,
  gardenId: placement?.gardenId ?? '',
  areaId: placement?.areaId ?? undefined,
  bedId: placement?.bedId ?? '',
  squareRow: placement?.squareRow ?? 0,
  squareCol: placement?.squareCol ?? 0,
  cropId: placement?.cropId ?? '',
  status: placement?.status ?? 'planned',
  plannedSowDate: placement?.plannedSowDate,
  actualSowDate: placement?.actualSowDate,
  actualHarvestDate: placement?.actualHarvestDate,
  plantsInSquare: placement?.plantsInSquare,
  successionIndex: placement?.successionIndex,
  createdAt: placement?.createdAt ?? now(),
  updatedAt: placement?.updatedAt ?? now(),
});

const normalizeTarget = (target: any): CropTargetRecord => ({
  id: (target?._id ?? target?.id ?? makeLocalId('target')) as string,
  gardenId: target?.gardenId ?? '',
  areaId: target?.areaId ?? undefined,
  bedId: target?.bedId ?? undefined,
  cropId: target?.cropId ?? '',
  targetPlants: target?.targetPlants ?? 0,
  minPlants: target?.minPlants,
  maxPlants: target?.maxPlants,
  notes: target?.notes,
  createdAt: target?.createdAt ?? now(),
  updatedAt: target?.updatedAt ?? now(),
});

const normalizeCrop = (crop: any): CropRecord => ({
  id: (crop?._id ?? crop?.id ?? makeLocalId('crop')) as string,
  slug: crop?.slug ?? crop?.commonName?.toLowerCase?.().replace(/\s+/g, '-') ?? 'crop',
  commonName: crop?.commonName ?? 'Crop',
  varietyName: crop?.varietyName,
  lifecycle: crop?.lifecycle,
  spacingPerSquare: crop?.spacing?.perSquare ?? crop?.spacingPerSquare,
  notes: crop?.notes,
  createdAt: crop?.createdAt ?? now(),
  updatedAt: crop?.updatedAt ?? now(),
});

async function cachePulledData(gardenId: string) {
  const pulled = await convexAdapter.pullAll(gardenId);
  if (!pulled.garden) return null;

  const garden = normalizeGarden(pulled.garden);
  const areas = pulled.areas.map(normalizeArea);
  const beds = pulled.beds.map(normalizeBed);
  const placements = pulled.placements.map(normalizePlacement);
  const targets = pulled.cropTargets.map(normalizeTarget);
  const crops = pulled.crops.map(normalizeCrop);

  await storage.transaction(async () => {
    await db.placements.where('gardenId').equals(gardenId).delete();
    await db.cropTargets.where('gardenId').equals(gardenId).delete();
    await storage.bulkUpsert('gardens', [garden]);
    await storage.bulkUpsert('areas', areas);
    await storage.bulkUpsert('beds', beds);
    await storage.bulkUpsert('placements', placements);
    await storage.bulkUpsert('cropTargets', targets);
    await storage.bulkUpsert('crops', crops);
  });

  return garden;
}

async function seedLocalDemo() {
  const garden: GardenRecord = {
    id: 'local-demo-garden',
    name: 'Demo Garden',
    ownerId: 'demo-owner',
    createdAt: now(),
    updatedAt: now(),
  };

  const areas: AreaRecord[] = [
    { id: 'local-area-1', gardenId: garden.id, name: 'Row 1', kind: 'field', layout: { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' }, createdAt: now(), updatedAt: now() },
    { id: 'local-area-2', gardenId: garden.id, name: 'Row 2', kind: 'field', layout: { x: 0, y: 15, orientationDeg: 0, stacking: 'horizontal' }, createdAt: now(), updatedAt: now() },
    { id: 'local-area-3', gardenId: garden.id, name: 'Row 3', kind: 'field', layout: { x: 0, y: 30, orientationDeg: 0, stacking: 'horizontal' }, createdAt: now(), updatedAt: now() },
  ];

  const beds: BedRecord[] = [
    { id: 'local-bed-1', gardenId: garden.id, areaId: 'local-area-1', name: 'Bed 1', widthFt: 4, lengthFt: 10, origin: { x: 0, y: 0 }, orientationDeg: 0, createdAt: now(), updatedAt: now() },
    { id: 'local-bed-2', gardenId: garden.id, areaId: 'local-area-1', name: 'Bed 2', widthFt: 4, lengthFt: 10, origin: { x: 5, y: 0 }, orientationDeg: 0, createdAt: now(), updatedAt: now() },
    { id: 'local-bed-3', gardenId: garden.id, areaId: 'local-area-1', name: 'Bed 3', widthFt: 4, lengthFt: 10, origin: { x: 10, y: 0 }, orientationDeg: 0, createdAt: now(), updatedAt: now() },
    { id: 'local-bed-4', gardenId: garden.id, areaId: 'local-area-2', name: 'Bed 1', widthFt: 4, lengthFt: 10, origin: { x: 0, y: 0 }, orientationDeg: 0, createdAt: now(), updatedAt: now() },
    { id: 'local-bed-5', gardenId: garden.id, areaId: 'local-area-2', name: 'Bed 2', widthFt: 4, lengthFt: 10, origin: { x: 5, y: 0 }, orientationDeg: 0, createdAt: now(), updatedAt: now() },
    { id: 'local-bed-6', gardenId: garden.id, areaId: 'local-area-3', name: 'Bed 1', widthFt: 4, lengthFt: 10, origin: { x: 0, y: 0 }, orientationDeg: 0, createdAt: now(), updatedAt: now() },
  ];

  const crops: CropRecord[] = [
    { id: 'local-crop-carrot', slug: 'carrot', commonName: 'Carrot', spacingPerSquare: 16 },
    { id: 'local-crop-lettuce', slug: 'lettuce', commonName: 'Lettuce', spacingPerSquare: 4 },
    { id: 'local-crop-tomato', slug: 'tomato', commonName: 'Tomato', spacingPerSquare: 1 },
    { id: 'local-crop-bush-bean', slug: 'bush-bean', commonName: 'Bush Bean', spacingPerSquare: 4 },
    { id: 'local-crop-kale', slug: 'kale', commonName: 'Kale', spacingPerSquare: 1 },
  ];

  await storage.transaction(async () => {
    await storage.bulkUpsert('gardens', [garden]);
    await storage.bulkUpsert('areas', areas);
    await storage.bulkUpsert('beds', beds);
    await storage.bulkUpsert('crops', crops);
  });

  return garden;
}

async function enqueueOutbox(entityType: OutboxItem['entityType'], opType: OutboxItem['opType'], payload: unknown) {
  const item: OutboxItem = {
    id: makeLocalId('outbox'),
    createdAt: now(),
    updatedAt: now(),
    entityType,
    opType,
    payloadJson: JSON.stringify(payload),
    status: 'pending',
    retryCount: 0,
  };
  await storage.upsert('outbox', item);
  return item;
}

export const repo = {
  async getActiveGarden() {
    const gardens = await storage.query('gardens');
    if (gardens.length > 0) {
      const sorted = [...gardens].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
      return sorted[0];
    }

    try {
      const demoResult = await convexAdapter.resetDemoData();
      if (demoResult?.gardenId) {
        const cached = await cachePulledData(demoResult.gardenId);
        if (cached) return cached;
      }
    } catch (err) {
      console.warn('[offline] Unable to seed from Convex', err);
    }

    return seedLocalDemo();
  },

  async listAreas(gardenId: string) {
    const areas = await storage.query('areas', (area) => area.gardenId === gardenId);
    return areas.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  },

  async listBeds(gardenId: string) {
    const beds = await storage.query('beds', (bed) => bed.gardenId === gardenId);
    return beds.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  },

  async listPlacements(gardenId: string) {
    return storage.query('placements', (p) => p.gardenId === gardenId);
  },

  async listCropTargets(gardenId: string) {
    return storage.query('cropTargets', (t) => t.gardenId === gardenId);
  },

  async listCrops() {
    const crops = await storage.query('crops');
    return crops.sort((a, b) => a.commonName.localeCompare(b.commonName));
  },

  async upsertArea(area: Partial<AreaRecord> & { gardenId: string; name: string; kind?: AreaRecord['kind']; id?: string }) {
    const existing = area.id ? await storage.get('areas', area.id) : undefined;
    const record: AreaRecord = {
      id: existing?.id ?? area.id ?? makeLocalId('area'),
      gardenId: area.gardenId,
      name: area.name,
      kind: area.kind ?? existing?.kind ?? 'field',
      layout: area.layout ?? existing?.layout,
      createdAt: existing?.createdAt ?? now(),
      updatedAt: now(),
    };

    await storage.upsert('areas', record);
    await enqueueOutbox('areas', 'upsert', { area: record });
    return record;
  },

  async updateAreaLayout(areaId: string, layout: NonNullable<AreaRecord['layout']>) {
    const area = await storage.get('areas', areaId);
    if (!area) return null;
    const next: AreaRecord = { ...area, layout, updatedAt: now() };
    await storage.upsert('areas', next);
    await enqueueOutbox('areas', 'upsert', { area: next });
    return next;
  },

  async deleteArea(areaId: string) {
    await storage.remove('areas', areaId);
    await enqueueOutbox('areas', 'delete', { areaId });
  },

  async upsertBed(bed: Partial<BedRecord> & { id: string }) {
    const existing = await storage.get('beds', bed.id);
    if (!existing) return null;
    const next: BedRecord = { ...existing, ...bed, updatedAt: now() } as BedRecord;
    await storage.upsert('beds', next);
    await enqueueOutbox('beds', 'upsert', { bed: next });
    return next;
  },

  async assignBedToArea(bedId: string, areaId?: string) {
    const bed = await storage.get('beds', bedId);
    if (!bed) return null;
    const next: BedRecord = { ...bed, areaId: areaId || undefined, updatedAt: now() };
    await storage.upsert('beds', next);
    await enqueueOutbox('beds', 'upsert', { bed: next });
    return next;
  },

  async togglePlacement({
    bedId,
    row,
    col,
    cropId,
    gardenId,
    areaId,
    status,
  }: {
    bedId: string;
    row: number;
    col: number;
    cropId: string;
    gardenId: string;
    areaId?: string;
    status?: PlacementRecord['status'];
  }) {
    const existing = (await storage.query('placements', (p) => p.bedId === bedId && p.squareRow === row && p.squareCol === col))[0];
    if (existing) {
      await storage.remove('placements', existing.id);
      await enqueueOutbox('placements', 'removePlacement', {
        bedId,
        squareRow: row,
        squareCol: col,
      });
      return null;
    }

    const placement: PlacementRecord = {
      id: makeLocalId('placement'),
      gardenId,
      areaId,
      bedId,
      squareRow: row,
      squareCol: col,
      cropId,
      status: status ?? 'planned',
      createdAt: now(),
      updatedAt: now(),
    };
    await storage.upsert('placements', placement);
    await enqueueOutbox('placements', 'applyPlacement', {
      gardenId,
      areaId,
      bedId,
      squareRow: row,
      squareCol: col,
      cropId,
      status: placement.status ?? 'planned',
    });
    return placement;
  },

  async removePlacements(
    cells: Array<{ bedId: string; row: number; col: number }>
  ) {
    if (cells.length === 0) return;

    const unique = new Map<string, { bedId: string; row: number; col: number }>();
    cells.forEach((c) => unique.set(`${c.bedId}:${c.row}:${c.col}`, c));

    await storage.transaction(async () => {
      for (const cell of unique.values()) {
        const existing = (
          await storage.query(
            'placements',
            (p) => p.bedId === cell.bedId && p.squareRow === cell.row && p.squareCol === cell.col
          )
        )[0];
        if (!existing) continue;
        await storage.remove('placements', existing.id);
        await enqueueOutbox('placements', 'removePlacement', {
          bedId: cell.bedId,
          squareRow: cell.row,
          squareCol: cell.col,
        });
      }
    });
  },

  async updatePlacementsStatus(
    cells: Array<{ bedId: string; row: number; col: number }>,
    status: NonNullable<PlacementRecord['status']>
  ) {
    if (cells.length === 0) return;

    const unique = new Map<string, { bedId: string; row: number; col: number }>();
    cells.forEach((c) => unique.set(`${c.bedId}:${c.row}:${c.col}`, c));

    await storage.transaction(async () => {
      for (const cell of unique.values()) {
        const existing = (
          await storage.query(
            'placements',
            (p) => p.bedId === cell.bedId && p.squareRow === cell.row && p.squareCol === cell.col
          )
        )[0];
        if (!existing) continue;
        const updated: PlacementRecord = { ...existing, status, updatedAt: now() };
        await storage.upsert('placements', updated);
        await enqueueOutbox('placements', 'applyPlacement', {
          gardenId: updated.gardenId,
          areaId: updated.areaId,
          bedId: updated.bedId,
          squareRow: updated.squareRow,
          squareCol: updated.squareCol,
          cropId: updated.cropId,
          status: updated.status ?? 'planned',
        });
      }
    });
  },

  async applyPlacements(
    cells: Array<{ bedId: string; row: number; col: number; cropId: string; gardenId: string; areaId?: string; status?: PlacementRecord['status'] }>
  ) {
    if (cells.length === 0) return [] as PlacementRecord[];

    const uniqueByKey = new Map<string, { bedId: string; row: number; col: number; cropId: string; gardenId: string; areaId?: string; status?: PlacementRecord['status'] }>();
    cells.forEach((cell) => {
      uniqueByKey.set(`${cell.bedId}:${cell.row}:${cell.col}`, cell);
    });

    const updated: PlacementRecord[] = [];

    await storage.transaction(async () => {
      for (const cell of uniqueByKey.values()) {
        const existing = (
          await storage.query(
            'placements',
            (p) => p.bedId === cell.bedId && p.squareRow === cell.row && p.squareCol === cell.col
          )
        )[0];

        const placement: PlacementRecord = existing
          ? { ...existing, cropId: cell.cropId, status: cell.status ?? existing.status ?? 'planned', updatedAt: now() }
          : {
              id: makeLocalId('placement'),
              gardenId: cell.gardenId,
              areaId: cell.areaId,
              bedId: cell.bedId,
              squareRow: cell.row,
              squareCol: cell.col,
              cropId: cell.cropId,
              status: cell.status ?? 'planned',
              createdAt: now(),
              updatedAt: now(),
            };

        await storage.upsert('placements', placement);
        await enqueueOutbox('placements', 'applyPlacement', {
          gardenId: placement.gardenId,
          areaId: placement.areaId,
          bedId: placement.bedId,
          squareRow: placement.squareRow,
          squareCol: placement.squareCol,
          cropId: placement.cropId,
          status: placement.status ?? 'planned',
        });

        updated.push(placement);
      }
    });

    return updated;
  },

  async upsertCropTarget(target: { gardenId: string; areaId?: string; bedId?: string; cropId: string; targetPlants: number; minPlants?: number; maxPlants?: number; notes?: string }) {
    const existing = (await storage.query('cropTargets', (t) => t.gardenId === target.gardenId && (t.areaId ?? null) === (target.areaId ?? null) && (t.bedId ?? null) === (target.bedId ?? null) && t.cropId === target.cropId))[0];

    const record: CropTargetRecord = {
      id: existing?.id ?? makeLocalId('target'),
      gardenId: target.gardenId,
      areaId: target.areaId,
      bedId: target.bedId,
      cropId: target.cropId,
      targetPlants: target.targetPlants,
      minPlants: target.minPlants,
      maxPlants: target.maxPlants,
      notes: target.notes,
      createdAt: existing?.createdAt ?? now(),
      updatedAt: now(),
    };

    await storage.upsert('cropTargets', record);
    await enqueueOutbox('cropTargets', 'upsertTarget', record);
    return record;
  },

  async getBed(bedId: string) {
    return storage.get('beds', bedId);
  },

  async clearForGarden(gardenId: string, tables: TableName[]) {
    await storage.transaction(async () => {
      await Promise.all(
        tables.map(async (table) => {
          await (db as any)[table].where('gardenId').equals(gardenId).delete();
        })
      );
    });
  },

  async replaceWithRemote(gardenId: string) {
    return cachePulledData(gardenId);
  },

  async logCellEvent(event: Omit<CellLogRecord, 'id' | 'createdAt'>) {
    const record: CellLogRecord = {
      ...event,
      id: makeLocalId('log'),
      createdAt: now(),
    };
    await storage.upsert('cellLogs', record);
    await enqueueOutbox('cellLogs', 'logEvent', record);
    return record;
  },

  async listCellLogs(bedId: string, row: number, col: number) {
    const logs = await storage.query('cellLogs', (l) => l.bedId === bedId && l.squareRow === row && l.squareCol === col);
    return logs.sort((a, b) => b.createdAt - a.createdAt);
  },
};
