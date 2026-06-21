import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Vehicle,
  FuelRecord,
  MaintenanceRecord,
  MaintenanceSetting,
  MaintenanceAlert,
  MaintenanceType,
} from "@/types";
import {
  mockVehicles,
  mockFuelRecords,
  mockMaintenanceRecords,
  mockMaintenanceSettings,
} from "@/data/mockData";
import { generateId, isInCurrentMonth } from "@/utils";

interface StoreState {
  vehicles: Vehicle[];
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  maintenanceSettings: MaintenanceSetting[];

  addVehicle: (data: Omit<Vehicle, "id" | "createdAt" | "currentMileage">) => void;
  updateVehicle: (id: string, data: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  getVehicle: (id: string) => Vehicle | undefined;

  addFuelRecord: (data: Omit<FuelRecord, "id" | "fuelConsumption" | "createdAt">) => void;
  deleteFuelRecord: (id: string) => void;
  getVehicleFuelRecords: (vehicleId: string) => FuelRecord[];

  addMaintenanceRecord: (data: Omit<MaintenanceRecord, "id" | "createdAt">) => void;
  deleteMaintenanceRecord: (id: string) => void;
  getVehicleMaintenanceRecords: (vehicleId: string) => MaintenanceRecord[];

  updateMaintenanceSetting: (vehicleId: string, data: Partial<MaintenanceSetting>) => void;
  getMaintenanceAlerts: () => MaintenanceAlert[];

  getMonthlyStats: () => {
    totalFuelCost: number;
    totalMaintenanceCost: number;
    totalCost: number;
    fuelCostByVehicle: Record<string, number>;
    maintenanceCostByVehicle: Record<string, number>;
    fuelConsumptionByVehicle: Record<string, number | null>;
  };

  resetData: () => void;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      vehicles: mockVehicles,
      fuelRecords: mockFuelRecords,
      maintenanceRecords: mockMaintenanceRecords,
      maintenanceSettings: mockMaintenanceSettings,

      addVehicle: (data) =>
        set((state) => ({
          vehicles: [
            ...state.vehicles,
            {
              ...data,
              currentMileage: data.initialMileage,
              id: generateId(),
              createdAt: new Date().toISOString(),
            },
          ],
          maintenanceSettings: [
            ...state.maintenanceSettings,
            {
              id: generateId(),
              vehicleId: "",
              intervalKm: 5000,
              lastMaintenanceKm: data.initialMileage,
              enabled: true,
            },
          ],
        })),

      updateVehicle: (id, data) =>
        set((state) => ({
          vehicles: state.vehicles.map((v) =>
            v.id === id ? { ...v, ...data } : v
          ),
        })),

      deleteVehicle: (id) =>
        set((state) => ({
          vehicles: state.vehicles.filter((v) => v.id !== id),
          fuelRecords: state.fuelRecords.filter((r) => r.vehicleId !== id),
          maintenanceRecords: state.maintenanceRecords.filter(
            (r) => r.vehicleId !== id
          ),
          maintenanceSettings: state.maintenanceSettings.filter(
            (s) => s.vehicleId !== id
          ),
        })),

      getVehicle: (id) => get().vehicles.find((v) => v.id === id),

      addFuelRecord: (data) => {
        const state = get();
        const vehicleRecords = state.fuelRecords
          .filter((r) => r.vehicleId === data.vehicleId)
          .sort(
            (a, b) =>
              new Date(a.date).getTime() - new Date(b.date).getTime()
          );
        const lastRecord = vehicleRecords[vehicleRecords.length - 1];
        let fuelConsumption: number | null = null;

        if (lastRecord) {
          const distance = data.mileage - lastRecord.mileage;
          if (distance > 0) {
            fuelConsumption =
              Math.round((data.liters / distance) * 100 * 10) / 10;
          }
        }

        const newRecord: FuelRecord = {
          ...data,
          fuelConsumption,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };

        set((state) => ({
          fuelRecords: [newRecord, ...state.fuelRecords].sort(
            (a, b) =>
              new Date(b.date).getTime() - new Date(a.date).getTime()
          ),
          vehicles: state.vehicles.map((v) =>
            v.id === data.vehicleId && data.mileage > v.currentMileage
              ? { ...v, currentMileage: data.mileage }
              : v
          ),
        }));
      },

      deleteFuelRecord: (id) =>
        set((state) => ({
          fuelRecords: state.fuelRecords.filter((r) => r.id !== id),
        })),

      getVehicleFuelRecords: (vehicleId) =>
        get()
          .fuelRecords.filter((r) => r.vehicleId === vehicleId)
          .sort(
            (a, b) =>
              new Date(b.date).getTime() - new Date(a.date).getTime()
          ),

      addMaintenanceRecord: (data) => {
        const newRecord: MaintenanceRecord = {
          ...data,
          id: generateId(),
          createdAt: new Date().toISOString(),
        };

        set((state) => {
          const settingsUpdates =
            data.type === "常规保养"
              ? state.maintenanceSettings.map((s) =>
                  s.vehicleId === data.vehicleId
                    ? { ...s, lastMaintenanceKm: data.mileage }
                    : s
                )
              : state.maintenanceSettings;

          return {
            maintenanceRecords: [newRecord, ...state.maintenanceRecords].sort(
              (a, b) =>
                new Date(b.date).getTime() - new Date(a.date).getTime()
            ),
            maintenanceSettings: settingsUpdates,
            vehicles: state.vehicles.map((v) =>
              v.id === data.vehicleId && data.mileage > v.currentMileage
                ? { ...v, currentMileage: data.mileage }
                : v
            ),
          };
        });
      },

      deleteMaintenanceRecord: (id) =>
        set((state) => ({
          maintenanceRecords: state.maintenanceRecords.filter(
            (r) => r.id !== id
          ),
        })),

      getVehicleMaintenanceRecords: (vehicleId) =>
        get()
          .maintenanceRecords.filter((r) => r.vehicleId === vehicleId)
          .sort(
            (a, b) =>
              new Date(b.date).getTime() - new Date(a.date).getTime()
          ),

      updateMaintenanceSetting: (vehicleId, data) =>
        set((state) => {
          const existing = state.maintenanceSettings.find(
            (s) => s.vehicleId === vehicleId
          );
          if (existing) {
            return {
              maintenanceSettings: state.maintenanceSettings.map((s) =>
                s.vehicleId === vehicleId ? { ...s, ...data } : s
              ),
            };
          }
          return {
            maintenanceSettings: [
              ...state.maintenanceSettings,
              {
                id: generateId(),
                vehicleId,
                intervalKm: 5000,
                lastMaintenanceKm: 0,
                enabled: true,
                ...data,
              },
            ],
          };
        }),

      getMaintenanceAlerts: () => {
        const state = get();
        const alerts: MaintenanceAlert[] = [];

        state.vehicles.forEach((vehicle) => {
          const setting = state.maintenanceSettings.find(
            (s) => s.vehicleId === vehicle.id
          );
          if (!setting || !setting.enabled) return;

          const nextMaintenanceKm =
            setting.lastMaintenanceKm + setting.intervalKm;
          const remainingKm = nextMaintenanceKm - vehicle.currentMileage;

          let status: MaintenanceAlert["status"] = "normal";
          if (remainingKm <= 0) status = "danger";
          else if (remainingKm <= 500) status = "warning";

          if (status !== "normal") {
            alerts.push({
              vehicle,
              setting,
              remainingKm,
              nextMaintenanceKm,
              status,
            });
          }
        });

        return alerts.sort((a, b) => a.remainingKm - b.remainingKm);
      },

      getMonthlyStats: () => {
        const state = get();
        const monthlyFuel = state.fuelRecords.filter((r) =>
          isInCurrentMonth(r.date)
        );
        const monthlyMaintenance = state.maintenanceRecords.filter((r) =>
          isInCurrentMonth(r.date)
        );

        const totalFuelCost = monthlyFuel.reduce((sum, r) => sum + r.amount, 0);
        const totalMaintenanceCost = monthlyMaintenance.reduce(
          (sum, r) => sum + r.cost,
          0
        );

        const fuelCostByVehicle: Record<string, number> = {};
        const maintenanceCostByVehicle: Record<string, number> = {};

        state.vehicles.forEach((v) => {
          fuelCostByVehicle[v.id] = monthlyFuel
            .filter((r) => r.vehicleId === v.id)
            .reduce((sum, r) => sum + r.amount, 0);
          maintenanceCostByVehicle[v.id] = monthlyMaintenance
            .filter((r) => r.vehicleId === v.id)
            .reduce((sum, r) => sum + r.cost, 0);
        });

        const fuelConsumptionByVehicle: Record<string, number | null> = {};
        state.vehicles.forEach((v) => {
          const records = state.fuelRecords
            .filter((r) => r.vehicleId === v.id && isInCurrentMonth(r.date))
            .sort(
              (a, b) =>
                new Date(a.date).getTime() - new Date(b.date).getTime()
            );
          if (records.length >= 2) {
            const first = records[0];
            const last = records[records.length - 1];
            const totalLiters = records.reduce((sum, r) => sum + r.liters, 0);
            const distance = last.mileage - first.mileage;
            if (distance > 0) {
              fuelConsumptionByVehicle[v.id] =
                Math.round((totalLiters / distance) * 100 * 10) / 10;
            } else {
              fuelConsumptionByVehicle[v.id] = null;
            }
          } else {
            fuelConsumptionByVehicle[v.id] = null;
          }
        });

        return {
          totalFuelCost,
          totalMaintenanceCost,
          totalCost: totalFuelCost + totalMaintenanceCost,
          fuelCostByVehicle,
          maintenanceCostByVehicle,
          fuelConsumptionByVehicle,
        };
      },

      resetData: () =>
        set({
          vehicles: mockVehicles,
          fuelRecords: mockFuelRecords,
          maintenanceRecords: mockMaintenanceRecords,
          maintenanceSettings: mockMaintenanceSettings,
        }),
    }),
    {
      name: "fleet-management-storage",
    }
  )
);
