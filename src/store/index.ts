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
import { generateId, isInCurrentMonth, isInMonth } from "@/utils";

interface StoreState {
  vehicles: Vehicle[];
  fuelRecords: FuelRecord[];
  maintenanceRecords: MaintenanceRecord[];
  maintenanceSettings: MaintenanceSetting[];

  addVehicle: (data: Omit<Vehicle, "id" | "createdAt" | "currentMileage">) => void;
  updateVehicle: (id: string, data: Partial<Vehicle>) => void;
  deleteVehicle: (id: string) => void;
  getVehicle: (id: string) => Vehicle | undefined;

  addFuelRecord: (data: Omit<FuelRecord, "id" | "fuelConsumption" | "createdAt">) => { success: boolean; error?: string };
  deleteFuelRecord: (id: string) => void;
  getVehicleFuelRecords: (vehicleId: string) => FuelRecord[];

  addMaintenanceRecord: (data: Omit<MaintenanceRecord, "id" | "createdAt">) => { success: boolean; error?: string };
  deleteMaintenanceRecord: (id: string) => void;
  getVehicleMaintenanceRecords: (vehicleId: string) => MaintenanceRecord[];

  updateMaintenanceSetting: (vehicleId: string, data: Partial<MaintenanceSetting>) => void;
  getMaintenanceAlerts: () => MaintenanceAlert[];

  getMonthlyStats: (monthDate?: Date) => {
    totalFuelCost: number;
    totalMaintenanceCost: number;
    totalCost: number;
    fuelCostByVehicle: Record<string, number>;
    maintenanceCostByVehicle: Record<string, number>;
    fuelConsumptionByVehicle: Record<string, number | null>;
    hasData: boolean;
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

      addVehicle: (data) => {
        const vehicleId = generateId();
        const newVehicle: Vehicle = {
          ...data,
          currentMileage: data.initialMileage,
          id: vehicleId,
          createdAt: new Date().toISOString(),
        };
        const newSetting: MaintenanceSetting = {
          id: generateId(),
          vehicleId: vehicleId,
          intervalKm: 5000,
          lastMaintenanceKm: data.initialMileage,
          enabled: true,
        };
        set((state) => ({
          vehicles: [...state.vehicles, newVehicle],
          maintenanceSettings: [...state.maintenanceSettings, newSetting],
        }));
      },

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
        const vehicle = state.vehicles.find((v) => v.id === data.vehicleId);

        if (!vehicle) {
          return { success: false, error: "车辆不存在" };
        }

        if (data.mileage < vehicle.currentMileage) {
          return {
            success: false,
            error: `里程数不能低于车辆当前里程 ${vehicle.currentMileage.toLocaleString()} km`,
          };
        }

        const vehicleRecords = state.fuelRecords
          .filter((r) => r.vehicleId === data.vehicleId)
          .sort(
            (a, b) =>
              new Date(a.date).getTime() - new Date(b.date).getTime()
          );
        const lastRecord = vehicleRecords[vehicleRecords.length - 1];

        if (lastRecord && data.mileage <= lastRecord.mileage) {
          return {
            success: false,
            error: `里程数必须大于上次加油记录的 ${lastRecord.mileage.toLocaleString()} km`,
          };
        }

        if (data.liters <= 0) {
          return { success: false, error: "加油量必须大于0" };
        }

        if (data.amount <= 0) {
          return { success: false, error: "金额必须大于0" };
        }

        const pricePerLiter = data.amount / data.liters;
        if (pricePerLiter < 5 || pricePerLiter > 15) {
          return {
            success: false,
            error: `油价异常 (¥${pricePerLiter.toFixed(2)}/L)，请检查加油量和金额`,
          };
        }

        if (lastRecord) {
          const distance = data.mileage - lastRecord.mileage;
          const expectedLiters = (distance / 100) * 30;
          if (data.liters > expectedLiters * 2) {
            return {
              success: false,
              error: `加油量异常，行驶 ${distance} km 最多预计 ${expectedLiters.toFixed(
                0
              )} L，请检查数据`,
            };
          }
        }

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

        return { success: true };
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
        const state = get();
        const vehicle = state.vehicles.find((v) => v.id === data.vehicleId);

        if (!vehicle) {
          return { success: false, error: "车辆不存在" };
        }

        if (data.mileage < vehicle.currentMileage) {
          return {
            success: false,
            error: `里程数不能低于车辆当前里程 ${vehicle.currentMileage.toLocaleString()} km`,
          };
        }

        const vehicleRecords = state.maintenanceRecords
          .filter((r) => r.vehicleId === data.vehicleId)
          .sort(
            (a, b) =>
              new Date(a.date).getTime() - new Date(b.date).getTime()
          );
        const lastRecord = vehicleRecords[vehicleRecords.length - 1];

        if (lastRecord && data.mileage < lastRecord.mileage) {
          return {
            success: false,
            error: `里程数不能低于上次维修记录的 ${lastRecord.mileage.toLocaleString()} km`,
          };
        }

        if (data.cost < 0) {
          return { success: false, error: "维修费用不能为负数" };
        }

        if (data.type === "常规保养") {
          const setting = state.maintenanceSettings.find(
            (s) => s.vehicleId === data.vehicleId
          );
          if (setting) {
            const distanceSinceLast = data.mileage - setting.lastMaintenanceKm;
            if (distanceSinceLast < 0) {
              return {
                success: false,
                error: `保养里程异常，上次保养里程为 ${setting.lastMaintenanceKm.toLocaleString()} km`,
              };
            }
          }
        }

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

        return { success: true };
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

      getMonthlyStats: (monthDate?: Date) => {
        const state = get();
        const targetDate = monthDate || new Date();
        const filterFn = (dateStr: string) =>
          monthDate ? isInMonth(dateStr, monthDate) : isInCurrentMonth(dateStr);

        const monthlyFuel = state.fuelRecords.filter((r) => filterFn(r.date));
        const monthlyMaintenance = state.maintenanceRecords.filter((r) =>
          filterFn(r.date)
        );

        const hasData = monthlyFuel.length > 0 || monthlyMaintenance.length > 0;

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
            .filter((r) => r.vehicleId === v.id && filterFn(r.date))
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
          hasData,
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
