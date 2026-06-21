import { useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Phone,
  Gauge,
  Calendar,
  Fuel,
  Wrench,
  AlertTriangle,
} from "lucide-react";
import { useStore } from "@/store";
import {
  formatCurrency,
  formatDate,
  formatMileage,
  formatFuelConsumption,
  getMaintenanceTypeColor,
  getMaintenanceTypeDotColor,
} from "@/utils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { parseISO } from "date-fns";

export default function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const allVehicles = useStore((s) => s.vehicles);
  const allFuelRecords = useStore((s) => s.fuelRecords);
  const allMaintenanceRecords = useStore((s) => s.maintenanceRecords);
  const allMaintenanceSettings = useStore((s) => s.maintenanceSettings);

  const vehicle = useMemo(
    () => allVehicles.find((v) => v.id === id),
    [allVehicles, id]
  );

  const fuelRecords = useMemo(
    () =>
      allFuelRecords
        .filter((r) => r.vehicleId === id)
        .sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        ),
    [allFuelRecords, id]
  );

  const maintenanceRecords = useMemo(
    () =>
      allMaintenanceRecords
        .filter((r) => r.vehicleId === id)
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        ),
    [allMaintenanceRecords, id]
  );

  const setting = useMemo(
    () => allMaintenanceSettings.find((s) => s.vehicleId === id),
    [allMaintenanceSettings, id]
  );

  const alert = useMemo(() => {
    if (!vehicle || !setting || !setting.enabled) return null;
    const nextMaintenanceKm = setting.lastMaintenanceKm + setting.intervalKm;
    const remainingKm = nextMaintenanceKm - vehicle.currentMileage;

    let status: "normal" | "warning" | "danger" = "normal";
    if (remainingKm <= 0) status = "danger";
    else if (remainingKm <= 500) status = "warning";

    if (status === "normal") return null;
    return { vehicle, setting, remainingKm, nextMaintenanceKm, status };
  }, [vehicle, setting]);

  if (!vehicle) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">车辆不存在</p>
        <Link to="/vehicles" className="btn-primary mt-4 inline-flex">
          <ArrowLeft className="w-4 h-4" />
          返回列表
        </Link>
      </div>
    );
  }

  const fuelChartData = fuelRecords
    .filter((r) => r.fuelConsumption !== null)
    .map((r) => ({
      date: formatDate(r.date),
      油耗: r.fuelConsumption,
    }));

  const totalFuelCost = fuelRecords.reduce((sum, r) => sum + r.amount, 0);
  const totalMaintCost = maintenanceRecords.reduce((sum, r) => sum + r.cost, 0);

  const validFuelRecords = fuelRecords.filter(
    (r) => r.fuelConsumption !== null
  );
  const avgConsumption =
    validFuelRecords.length > 0
      ? validFuelRecords.reduce(
          (sum, r) => sum + (r.fuelConsumption || 0),
          0
        ) / validFuelRecords.length
      : null;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/vehicles")}
          className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-800 font-mono">
            {vehicle.plateNumber}
          </h2>
          <p className="text-sm text-slate-500">{vehicle.model}</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-brand-50">
              <Gauge className="w-5 h-5 text-brand-700" />
            </div>
            <span className="text-sm text-slate-500">当前里程</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-800">
            {formatMileage(vehicle.currentMileage)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-emerald-50">
              <Fuel className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-sm text-slate-500">累计油费</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-800">
            {formatCurrency(totalFuelCost)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-amber-50">
              <Wrench className="w-5 h-5 text-amber-600" />
            </div>
            <span className="text-sm text-slate-500">累计维修费</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-800">
            {formatCurrency(totalMaintCost)}
          </p>
        </div>
        <div className="card p-5">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 rounded-lg bg-slate-100">
              <Calendar className="w-5 h-5 text-slate-600" />
            </div>
            <span className="text-sm text-slate-500">平均油耗</span>
          </div>
          <p className="text-2xl font-bold font-mono text-slate-800">
            {avgConsumption !== null
              ? formatFuelConsumption(avgConsumption)
              : "--"}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-4">基本信息</h3>
          <div className="space-y-3.5">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-400">所属司机</p>
                <p className="text-slate-700">{vehicle.driverName}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-400">联系电话</p>
                <p className="text-slate-700">{vehicle.driverPhone || "--"}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Gauge className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-400">初始里程</p>
                <p className="text-slate-700 font-mono">
                  {formatMileage(vehicle.initialMileage)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-xs text-slate-400">建档时间</p>
                <p className="text-slate-700">{formatDate(vehicle.createdAt)}</p>
              </div>
            </div>
          </div>

          {alert && (
            <div
              className={`mt-5 p-4 rounded-xl border ${
                alert.status === "danger"
                  ? "bg-red-50 border-red-200"
                  : "bg-amber-50 border-amber-200"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle
                  className={`w-5 h-5 ${
                    alert.status === "danger" ? "text-red-500" : "text-amber-500"
                  }`}
                />
                <span
                  className={`font-medium ${
                    alert.status === "danger"
                      ? "text-red-700"
                      : "text-amber-700"
                  }`}
                >
                  {alert.status === "danger"
                    ? "已超出保养里程！"
                    : "即将需要保养"}
                </span>
              </div>
              <p className="text-sm text-slate-600">
                下次保养里程：
                <span className="font-mono font-medium">
                  {formatMileage(alert.nextMaintenanceKm)}
                </span>
              </p>
              <p className="text-sm text-slate-600 mt-0.5">
                {alert.remainingKm <= 0
                  ? `已超出 ${Math.abs(alert.remainingKm).toLocaleString()} km`
                  : `还剩 ${alert.remainingKm.toLocaleString()} km`}
              </p>
            </div>
          )}
        </div>

        <div className="col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-800">油耗趋势图</h3>
            <span className="text-xs text-slate-400">单位：L/100km</span>
          </div>
          {fuelChartData.length < 2 ? (
            <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
              数据不足，至少需要2条有效加油记录
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={fuelChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                    domain={["auto", "auto"]}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    formatter={(value: number) => [`${value} L/100km`, "油耗"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="油耗"
                    stroke="#1e3a5f"
                    strokeWidth={2.5}
                    dot={{ fill: "#1e3a5f", r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-4">最近加油记录</h3>
          {fuelRecords.length === 0 ? (
            <p className="text-center text-slate-400 py-8 text-sm">
              暂无加油记录
            </p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-auto pr-2">
              {fuelRecords.slice(-10).reverse().map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between p-3 rounded-lg bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-700 font-mono">
                      {formatDate(r.date)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {r.liters}L · {formatMileage(r.mileage)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800 font-mono">
                      {formatCurrency(r.amount)}
                    </p>
                    <p className="text-xs text-emerald-600 mt-0.5">
                      {formatFuelConsumption(r.fuelConsumption)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-4">维修历史时间线</h3>
          {maintenanceRecords.length === 0 ? (
            <p className="text-center text-slate-400 py-8 text-sm">
              暂无维修记录
            </p>
          ) : (
            <div className="relative pl-6 space-y-5 max-h-96 overflow-auto pr-2">
              <div className="absolute left-2 top-1.5 bottom-1.5 w-0.5 bg-slate-200" />
              {maintenanceRecords.map((r) => (
                <div key={r.id} className="relative">
                  <div
                    className={`absolute -left-5 w-3.5 h-3.5 rounded-full border-2 border-white ${getMaintenanceTypeDotColor(
                      r.type
                    )}`}
                  />
                  <div
                    className={`p-3.5 rounded-xl border ${getMaintenanceTypeColor(
                      r.type
                    )}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/60">
                        {r.type}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        {formatDate(r.date)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{r.description}</p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/5">
                      <span className="text-xs text-slate-500">
                        {r.workshop}
                      </span>
                      <span className="text-sm font-semibold text-slate-800 font-mono">
                        {formatCurrency(r.cost)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
