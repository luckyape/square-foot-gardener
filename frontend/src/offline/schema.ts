export type GardenRecord = {
  id: string;
  name: string;
  ownerId: string;
  locationJson?: string;
  createdAt: number;
  updatedAt: number;
};

export type AreaRecord = {
  id: string;
  gardenId: string;
  name: string;
  kind: 'field' | 'greenhouse' | 'raisedBeds' | 'orchardEdge' | 'containers' | 'other';
  layout?: { x: number; y: number; orientationDeg?: number; stacking?: 'horizontal' | 'vertical' };
  createdAt: number;
  updatedAt: number;
};

export type BedRecord = {
  id: string;
  gardenId: string;
  areaId?: string;
  name: string;
  widthFt: number;
  lengthFt: number;
  origin?: { x: number; y: number };
  orientationDeg?: number;
  createdAt: number;
  updatedAt: number;
};

export type CropRecord = {
  id: string;
  slug: string;
  commonName: string;
  varietyName?: string;
  lifecycle?: string;
  spacingPerSquare?: number;
  notes?: string;
  createdAt?: number;
  updatedAt?: number;
};

export type PlacementRecord = {
  id: string;
  gardenId: string;
  areaId?: string;
  bedId: string;
  squareRow: number;
  squareCol: number;
  cropId: string;
  status?: 'planned' | 'planted' | 'ready' | 'harvested';
  plannedSowDate?: string;
  actualSowDate?: string;
  actualHarvestDate?: string;
  plantsInSquare?: number;
  successionIndex?: number;
  createdAt: number;
  updatedAt: number;
};

export type CropTargetRecord = {
  id: string;
  gardenId: string;
  areaId?: string;
  bedId?: string;
  cropId: string;
  targetPlants: number;
  minPlants?: number;
  maxPlants?: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
};

export type CellLogRecord = {
  id: string;
  gardenId: string;
  bedId: string;
  squareRow: number;
  squareCol: number;
  placementId?: string;
  type: 'status_change' | 'note' | 'assistant_note' | 'user_date';
  content?: string;
  targetDate?: string;
  previousStatus?: string;
  newStatus?: string;
  group?: string;
  tags?: string[];
  createdAt: number;
};

export type EntityType = 'gardens' | 'areas' | 'beds' | 'crops' | 'placements' | 'cropTargets' | 'cellLogs';
export type OutboxStatus = 'pending' | 'sent' | 'failed';
export type OutboxOp =
  | 'upsert'
  | 'delete'
  | 'applyPlacement'
  | 'removePlacement'
  | 'assignBed'
  | 'upsertTarget'
  | 'updateLayout'
  | 'logEvent';

export type OutboxItem = {
  id: string;
  createdAt: number;
  entityType: EntityType;
  opType: OutboxOp;
  payloadJson: string;
  status: OutboxStatus;
  lastError?: string;
  retryCount?: number;
  updatedAt?: number;
};

export type TableName = 'gardens' | 'areas' | 'beds' | 'crops' | 'placements' | 'cropTargets' | 'cellLogs' | 'outbox';

export type TableRecordMap = {
  gardens: GardenRecord;
  areas: AreaRecord;
  beds: BedRecord;
  crops: CropRecord;
  placements: PlacementRecord;
  cropTargets: CropTargetRecord;
  cellLogs: CellLogRecord;
  outbox: OutboxItem;
};

export type TableRecord<T extends TableName> = TableRecordMap[T];
