export type CropType = "permanente" | "transitorio";

export interface Crop {
  id: string;
  name: string;
  type: CropType;
  isCustom: boolean;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
  altitude?: number;
}

export interface GeoPhoto {
  id: string;
  uri: string;
  location: GeoPoint;
  timestamp: string;
  notes?: string;
}

export interface CostStage {
  unitCost: number;
  units: number;
  unitLabel: string;
  description?: string;
}

export interface CostBreakdown {
  germinador: CostStage;
  vivero: CostStage;
  preparacionTerreno: CostStage;
  siembra: CostStage;
  cosecha: CostStage;
  insumos: CostStage;
}

export type LocationMode = "point" | "polygon";

export interface RegistrationLocation {
  mode: LocationMode;
  point?: GeoPoint;
  polygon?: GeoPoint[];
}

export interface CostRegistration {
  id: string;
  date: string;
  cropId: string;
  cropName: string;
  cropType: CropType;
  costs: CostBreakdown;
  totalCost: number;
  location?: RegistrationLocation;
  photos: GeoPhoto[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
  synced: boolean;
}

export type SyncStatus = "idle" | "syncing" | "error";

export const DEFAULT_CROPS: Crop[] = [
  { id: "aguacate", name: "Aguacate", type: "permanente", isCustom: false },
  { id: "cacao", name: "Cacao", type: "permanente", isCustom: false },
  { id: "platano", name: "Plátano", type: "permanente", isCustom: false },
  { id: "cana_panelera", name: "Caña Panelera", type: "permanente", isCustom: false },
  { id: "limon", name: "Limón", type: "permanente", isCustom: false },
  { id: "cafe", name: "Café", type: "permanente", isCustom: false },
  { id: "mango", name: "Mango", type: "permanente", isCustom: false },
];

export const EMPTY_COST_STAGE: CostStage = {
  unitCost: 0,
  units: 0,
  unitLabel: "jornal",
  description: "",
};

export const EMPTY_COST_BREAKDOWN: CostBreakdown = {
  germinador: { ...EMPTY_COST_STAGE },
  vivero: { ...EMPTY_COST_STAGE },
  preparacionTerreno: { ...EMPTY_COST_STAGE },
  siembra: { ...EMPTY_COST_STAGE },
  cosecha: { ...EMPTY_COST_STAGE },
  insumos: { ...EMPTY_COST_STAGE },
};

export const COST_STAGE_LABELS: Record<keyof CostBreakdown, string> = {
  germinador: "Germinador",
  vivero: "Vivero",
  preparacionTerreno: "Preparación de Terreno",
  siembra: "Siembra",
  cosecha: "Cosecha",
  insumos: "Insumos",
};

export const UNIT_LABELS = [
  "jornal",
  "kg",
  "litro",
  "bulto",
  "ha",
  "unidad",
  "metro",
  "hora",
  "global",
];

export function calculateTotalCost(costs: CostBreakdown): number {
  return Object.values(costs).reduce((total, stage) => {
    return total + stage.unitCost * stage.units;
  }, 0);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function generateId(): string {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}
