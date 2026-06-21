import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Truck,
  Fuel,
  Wrench,
  Wallet,
  AlertTriangle,
  AlertCircle,
  Plus,
  ChevronRight,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { useStore } from "@/store";
import {
  formatCurrency,
  formatMileage,
  isInCurrentMonth,
} from "@/utils";
import { cn } from "@/lib/utils";

export default function Dashboard() {
  const navigate = useNavigate();
  const vehicles = useStore((s) => s.vehicles);
  const fuelRecords = useStore((s) => s.fuelRecords);
  const maintenanceRecords = useStore((s) => s.maintenanceRecords);
  const maintenanceSettings = useStore((s) => s.maintenanceSettings);

  const stats = useMemo(() => {
    const monthlyFuel = fuelRecords.filter((r) => isInCurrentMonth(r.date));
    const monthlyMaintenance = maintenanceRecords.filter((r) =>
      isInCurrentMonth(r.date)
    );

    const totalFuelCost = monthlyFuel.reduce((sum, r) => sum + r.amount, 0);
    const totalMaintenanceCost = monthlyMaintenance.reduce(
      (sum, r) => sum + r.cost,
      0
    );

    const fuelCostByVehicle: Record<string, number> = {};
    const maintenanceCostByVehicle: Record<string, number> = {};

    vehicles.forEach((v) => {
      fuelCostByVehicle[v.id] = monthlyFuel
        .filter((r) => r.vehicleId === v.id)
        .reduce((sum, r) => sum + r.amount, 0);
      maintenanceCostByVehicle[v.id] = monthlyMaintenance
        .filter((r) => r.vehicleId === v.id)
        .reduce((sum, r) => sum + r.cost, 0);
    });

    const fuelConsumptionByVehicle: Record<string, number | null> = {};
    vehicles.forEach((v) => {
      const records = fuelRecords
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
  }, [vehicles, fuelRecords, maintenanceRecords]);

  const alerts = useMemo(() => {
    const result: {
      vehicle: (typeof vehicles)[0];
      setting: (typeof maintenanceSettings)[0];
      remainingKm: number;
      nextMaintenanceKm: number;
      status: "normal" | "warning" | "danger";
    }[] = [];

    vehicles.forEach((vehicle) => {
      const setting = maintenanceSettings.find(
        (s) => s.vehicleId === vehicle.id
      );
      if (!setting || !setting.enabled) return;

      const nextMaintenanceKm = setting.lastMaintenanceKm + setting.intervalKm;
      const remainingKm = nextMaintenanceKm - vehicle.currentMileage;

      let status: "normal" | "warning" | "danger" = "normal";
      if (remainingKm <= 0) status = "danger";
      else if (remainingKm <= 500) status = "warning";

      if (status !== "normal") {
        result.push({ vehicle, setting, remainingKm, nextMaintenanceKm, status });
      }
    });

    return result.sort((a, b) => a.remainingKm - b.remainingKm);
  }, [vehicles, maintenanceSettings]);

  const statCards = [
    {
      label: "运营车辆",
      value: vehicles.length,
      unit: "辆",
      icon: Truck,
      gradient: "from-blue-500 to-blue-600",
      bg: "bg-blue-50",
      text: "text-blue-600",
    },
    {
      label: "当月油费",
      value: formatCurrency(stats.totalFuelCost),
      unit: "",
      icon: Fuel,
      gradient: "from-emerald-500 to-emerald-600",
      bg: "bg-emerald-50",
      text: "text-emerald-600",
    },
    {
      label: "当月维修费",
      value: formatCurrency(stats.totalMaintenanceCost),
      unit: "",
      icon: Wrench,
      gradient: "from-amber-500 to-amber-600",
      bg: "bg-amber-50",
      text: "text-amber-600",
    },
    {
      label: "当月总成本",
      value: formatCurrency(stats.totalCost),
      unit: "",
      icon: Wallet,
      gradient: "from-brand-600 to-brand-800",
      bg: "bg-brand-50",
      text: "text-brand-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="card p-5 card-hover relative overflow-hidden"
            >
              <div
                className={cn(
                  "absolute -right-6 -top-6 w-24 h-24 rounded-full opacity-10 bg-gradient-to-br",
                  card.gradient
                )}
              />
              <div className="relative">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{card.label}</p>
                    <p className="text-2xl font-bold text-slate-800 mt-1.5 font-mono">
                      {card.value}
                      <span className="text-sm font-normal text-slate-400 ml-1">
                        {card.unit}
                      </span>
                    </p>
                  </div>
                  <div className={cn("p-2.5 rounded-xl", card.bg)}>
                    <Icon className={cn("w-5 h-5", card.text)} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-slate-800">快捷操作</h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  快速录入日常运营数据
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate("/fuel")}
                className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 transition-all group"
              >
                <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center group-hover:bg-emerald-200 transition-colors">
                  <Fuel className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-slate-800">录入加油记录</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    自动计算百公里油耗
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 ml-auto" />
              </button>
              <button
                onClick={() => navigate("/maintenance")}
                className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50/50 transition-all group"
              >
                <div className="w-11 h-11 rounded-xl bg-amber-100 flex items-center justify-center group-hover:bg-amber-200 transition-colors">
                  <Wrench className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-left">
                  <p className="font-medium text-slate-800">提交维修申请</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    记录维修费用和里程
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 ml-auto" />
              </button>
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-slate-800">
                  车辆成本概览（当月）
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">
                  各车辆油费与维修费用对比
                </p>
              </div>
            </div>
            <div className="space-y-3">
              {vehicles.map((v) => {
                const fuelCost = stats.fuelCostByVehicle[v.id] || 0;
                const maintCost = stats.maintenanceCostByVehicle[v.id] || 0;
                const total = fuelCost + maintCost;
                const maxTotal = Math.max(
                  ...vehicles.map(
                    (vv) =>
                      (stats.fuelCostByVehicle[vv.id] || 0) +
                      (stats.maintenanceCostByVehicle[vv.id] || 0)
                  ),
                  1
                );
                const percentage = (total / maxTotal) * 100;

                return (
                  <div
                    key={v.id}
                    className="p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/vehicles/${v.id}`)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-slate-800">
                          {v.plateNumber}
                        </span>
                        <span className="text-xs text-slate-500">
                          {v.driverName}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-slate-700">
                        {formatCurrency(total)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                          className="h-full bg-emerald-500"
                          style={{
                            width: `${(fuelCost / Math.max(total, 1)) * 100}%`,
                          }}
                        />
                        <div
                          className="h-full bg-amber-500"
                          style={{
                            width: `${(maintCost / Math.max(total, 1)) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 w-36">
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                          油费
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="w-2 h-2 bg-amber-500 rounded-full" />
                          维修
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <h3 className="font-semibold text-slate-800">保养提醒</h3>
              </div>
              {alerts.length > 0 && (
                <span className="badge bg-red-50 text-red-600">
                  {alerts.length} 项待处理
                </span>
              )}
            </div>
            {alerts.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-3">
                  <TrendingDown className="w-6 h-6 text-emerald-600" />
                </div>
                <p className="text-sm text-slate-500">所有车辆状态良好</p>
                <p className="text-xs text-slate-400 mt-1">暂无保养提醒</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.vehicle.id}
                    onClick={() => navigate(`/vehicles/${alert.vehicle.id}`)}
                    className={cn(
                      "p-3 rounded-xl border cursor-pointer transition-all hover:shadow-sm",
                      alert.status === "danger"
                        ? "bg-red-50 border-red-200"
                        : "bg-amber-50 border-amber-200"
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-slate-800">
                          {alert.vehicle.plateNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          {alert.vehicle.driverName}
                        </p>
                      </div>
                      {alert.status === "danger" ? (
                        <AlertCircle className="w-5 h-5 text-red-500" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-amber-500" />
                      )}
                    </div>
                    <div className="mb-2">
                      <div className="flex justify-between text-xs mb-1">
                        <span
                          className={
                            alert.status === "danger"
                              ? "text-red-600 font-medium"
                              : "text-amber-600 font-medium"
                          }
                        >
                          {alert.remainingKm <= 0
                            ? "已超出保养里程"
                            : `还剩 ${Math.abs(alert.remainingKm).toLocaleString()} km`}
                        </span>
                        <span className="text-slate-400">
                          {formatMileage(alert.nextMaintenanceKm)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-white rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            alert.status === "danger"
                              ? "bg-red-500"
                              : "bg-amber-500"
                          )}
                          style={{
                            width: `${Math.max(
                              Math.min(
                                100 -
                                  (alert.remainingKm / alert.setting.intervalKm) *
                                    100,
                                100
                              ),
                              0
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
