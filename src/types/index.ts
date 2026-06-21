export interface Vehicle {
  id: string;
  plateNumber: string;
  model: string;
  initialMileage: number;
  currentMileage: number;
  driverName: string;
  driverPhone: string;
  createdAt: string;
}

export type MaintenanceType = "常规保养" | "故障维修" | "轮胎更换" | "其他";

export interface FuelRecord {
  id: string;
  vehicleId: string;
  date: string;
  liters: number;
  amount: number;
  mileage: number;
  fuelConsumption: number | null;
  notes?: string;
  createdAt: string;
}

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  date: string;
  type: MaintenanceType;
  description: string;
  workshop: string;
  cost: number;
  mileage: number;
  notes?: string;
  createdAt: string;
}

export interface MaintenanceSetting {
  id: string;
  vehicleId: string;
  intervalKm: number;
  lastMaintenanceKm: number;
  enabled: boolean;
}

export interface MaintenanceAlert {
  vehicle: Vehicle;
  setting: MaintenanceSetting;
  remainingKm: number;
  nextMaintenanceKm: number;
  status: "normal" | "warning" | "danger";
}
