export type ID = string;

export interface GardenLocation {
  lat?: number;
  lng?: number;
  timezone?: string;
  usdaZone?: string;
  frostProfileId?: string;
}

export interface Garden {
  id: ID;
  name: string;
  ownerId: ID;
  location?: GardenLocation;
  createdAt: number;
  updatedAt: number;
}

export type AreaKind =
  | 'field'
  | 'greenhouse'
  | 'raisedBeds'
  | 'orchardEdge'
  | 'containers'
  | 'other';

export interface AreaEnvironment {
  sun: 'full' | 'part' | 'shade';
  wind: 'sheltered' | 'exposed';
  isFrostPocket?: boolean;
}

export interface Area {
  id: ID;
  gardenId: ID;
  name: string;
  kind: AreaKind;
  notes?: string;
  environment?: AreaEnvironment;
  // layout: global garden position (anchor) for this area/row.
  layout?: {
    x: number;
    y: number;
    orientationDeg?: number;
    stacking?: 'horizontal' | 'vertical';
  };
  createdAt: number;
  updatedAt: number;
}

export interface Bed {
  id: ID;
  gardenId: ID;
  areaId: ID | null;
  name: string;
  widthFt: number;
  lengthFt: number;
  // origin: local offset within the area's coordinate system (feet).
  // If areaId is null/undefined, origin is treated as a global position.
  origin?: { x: number; y: number };
  orientationDeg?: number;
  createdAt: number;
  updatedAt: number;
}

export type CropLifecycle = 'annual' | 'biennial' | 'perennial';
export type FrostClass = 'tender' | 'half-hardy' | 'hardy';

export interface Crop {
  id: ID;
  slug: string;
  commonName: string;
  varietyName?: string;
  latinName?: string;
  lifecycle: CropLifecycle;
  spacing: { perSquare: number };
  daysToMaturity?: { fromSeed?: number; fromTransplant?: number };
  frostClass?: FrostClass;
  notes?: string;
}

export type PlacementStatus = 'planned' | 'planted' | 'ready' | 'harvested';

export interface Placement {
  id: ID;
  gardenId: ID;
  areaId: ID | null;
  bedId: ID;
  squareRow: number;
  squareCol: number;
  cropId: ID;
  status?: PlacementStatus;
  plannedSowDate?: string;
  actualSowDate?: string;
  actualHarvestDate?: string;
  plantsInSquare?: number;
  successionIndex?: number;
  createdAt: number;
  updatedAt: number;
}

export interface SquareAddress {
  bedId: ID;
  row: number;
  col: number;
}

export interface CropTarget {
  id: ID;
  gardenId: ID;
  areaId: ID | null;
  bedId: ID | null;
  cropId: ID;
  targetPlants: number;
  minPlants?: number;
  maxPlants?: number;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export type CellLogType = 'status_change' | 'note' | 'assistant_note' | 'user_date';

export interface CellLog {
  id: ID;
  gardenId: ID;
  bedId: ID;
  squareRow: number;
  squareCol: number;
  placementId?: ID;
  createdAt: number;
  type: CellLogType;
  content?: string;
  targetDate?: string;
  previousStatus?: string;
  newStatus?: string;
  group?: string;
  tags?: string[];
}
