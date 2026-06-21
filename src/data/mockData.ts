import type {
  Vehicle,
  FuelRecord,
  MaintenanceRecord,
  MaintenanceSetting,
} from "@/types";
import { addDays, subDays, format } from "date-fns";

const generateId = () => Math.random().toString(36).substring(2, 11);

const today = new Date();

export const mockVehicles: Vehicle[] = [
  {
    id: "v1",
    plateNumber: "京A·12345",
    model: "东风天锦KR",
    initialMileage: 50000,
    currentMileage: 68500,
    driverName: "张建国",
    driverPhone: "138****1234",
    createdAt: subDays(today, 180).toISOString(),
  },
  {
    id: "v2",
    plateNumber: "京B·67890",
    model: "解放J6L",
    initialMileage: 35000,
    currentMileage: 52300,
    driverName: "李志强",
    driverPhone: "139****5678",
    createdAt: subDays(today, 150).toISOString(),
  },
  {
    id: "v3",
    plateNumber: "京C·11111",
    model: "福田欧马可S5",
    initialMileage: 80000,
    currentMileage: 97800,
    driverName: "王德胜",
    driverPhone: "137****9012",
    createdAt: subDays(today, 200).toISOString(),
  },
  {
    id: "v4",
    plateNumber: "京D·22222",
    model: "江淮格尔发K6",
    initialMileage: 20000,
    currentMileage: 35600,
    driverName: "赵德明",
    driverPhone: "136****3456",
    createdAt: subDays(today, 90).toISOString(),
  },
  {
    id: "v5",
    plateNumber: "京E·33333",
    model: "重汽豪沃TH7",
    initialMileage: 120000,
    currentMileage: 145200,
    driverName: "刘建华",
    driverPhone: "135****7890",
    createdAt: subDays(today, 300).toISOString(),
  },
];

export const mockFuelRecords: FuelRecord[] = (() => {
  const records: FuelRecord[] = [];
  const vehiclesData: Record<string, { lastMileage: number; lastDate: Date }> = {};

  mockVehicles.forEach((v) => {
    vehiclesData[v.id] = {
      lastMileage: v.initialMileage,
      lastDate: subDays(today, 90),
    };
  });

  mockVehicles.forEach((vehicle) => {
    const count = 8 + Math.floor(Math.random() * 3);
    let lastMileage = vehicle.initialMileage;
    let lastDate = subDays(today, 90);

    for (let i = 0; i < count; i++) {
      const daysGap = 7 + Math.floor(Math.random() * 6);
      const mileageIncrease = 800 + Math.floor(Math.random() * 1500);
      const liters = 120 + Math.random() * 80;
      const pricePerLiter = 7.2 + Math.random() * 0.8;
      const amount = Math.round(liters * pricePerLiter * 100) / 100;

      lastDate = addDays(lastDate, daysGap);
      lastMileage += mileageIncrease;

      if (lastDate > today) break;

      const prevRecords = records.filter((r) => r.vehicleId === vehicle.id);
      const lastRecord = prevRecords[prevRecords.length - 1];
      let fuelConsumption: number | null = null;

      if (lastRecord) {
        const distance = lastMileage - lastRecord.mileage;
        if (distance > 0) {
          fuelConsumption = Math.round((liters / distance) * 100 * 10) / 10;
        }
      }

      records.push({
        id: generateId(),
        vehicleId: vehicle.id,
        date: lastDate.toISOString(),
        liters: Math.round(liters * 10) / 10,
        amount,
        mileage: lastMileage,
        fuelConsumption,
        createdAt: lastDate.toISOString(),
      });
    }
  });

  return records.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
})();

export const mockMaintenanceRecords: MaintenanceRecord[] = [
  {
    id: "m1",
    vehicleId: "v1",
    date: subDays(today, 80).toISOString(),
    type: "常规保养",
    description: "更换机油、机滤、空滤，检查底盘",
    workshop: "东风特约维修站（朝阳店）",
    cost: 1280,
    mileage: 58000,
    createdAt: subDays(today, 80).toISOString(),
  },
  {
    id: "m2",
    vehicleId: "v1",
    date: subDays(today, 25).toISOString(),
    type: "故障维修",
    description: "刹车系统异响，更换刹车片",
    workshop: "顺达汽修厂",
    cost: 860,
    mileage: 66200,
    createdAt: subDays(today, 25).toISOString(),
  },
  {
    id: "m3",
    vehicleId: "v2",
    date: subDays(today, 60).toISOString(),
    type: "轮胎更换",
    description: "更换两条前轮轮胎",
    workshop: "米其林驰加店",
    cost: 2400,
    mileage: 44500,
    createdAt: subDays(today, 60).toISOString(),
  },
  {
    id: "m4",
    vehicleId: "v2",
    date: subDays(today, 10).toISOString(),
    type: "常规保养",
    description: "5000公里例行保养",
    workshop: "解放授权服务中心",
    cost: 980,
    mileage: 51000,
    createdAt: subDays(today, 10).toISOString(),
  },
  {
    id: "m5",
    vehicleId: "v3",
    date: subDays(today, 70).toISOString(),
    type: "常规保养",
    description: "大保养，更换变速箱油",
    workshop: "福田服务站",
    cost: 2100,
    mileage: 89000,
    createdAt: subDays(today, 70).toISOString(),
  },
  {
    id: "m6",
    vehicleId: "v3",
    date: subDays(today, 5).toISOString(),
    type: "故障维修",
    description: "空调压缩机故障，更换压缩机",
    workshop: "顺达汽修厂",
    cost: 3200,
    mileage: 97200,
    createdAt: subDays(today, 5).toISOString(),
  },
  {
    id: "m7",
    vehicleId: "v4",
    date: subDays(today, 45).toISOString(),
    type: "常规保养",
    description: "首次保养，更换机油三滤",
    workshop: "江淮4S店",
    cost: 680,
    mileage: 28500,
    createdAt: subDays(today, 45).toISOString(),
  },
  {
    id: "m8",
    vehicleId: "v5",
    date: subDays(today, 100).toISOString(),
    type: "常规保养",
    description: "更换机油、防冻液、火花塞",
    workshop: "重汽服务中心",
    cost: 1850,
    mileage: 135000,
    createdAt: subDays(today, 100).toISOString(),
  },
  {
    id: "m9",
    vehicleId: "v5",
    date: subDays(today, 35).toISOString(),
    type: "其他",
    description: "安装GPS定位系统和行车记录仪",
    workshop: "车联科技",
    cost: 1580,
    mileage: 142000,
    createdAt: subDays(today, 35).toISOString(),
  },
];

export const mockMaintenanceSettings: MaintenanceSetting[] = mockVehicles.map(
  (v) => {
    const maintenanceRecords = mockMaintenanceRecords
      .filter((r) => r.vehicleId === v.id && r.type === "常规保养")
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime()
      );
    const lastKm =
      maintenanceRecords.length > 0
        ? maintenanceRecords[0].mileage
        : v.initialMileage;

    return {
      id: `ms-${v.id}`,
      vehicleId: v.id,
      intervalKm: 5000,
      lastMaintenanceKm: lastKm,
      enabled: true,
    };
  }
);
