import { useMemo } from "react";
import { useStore } from "@/store";
import {
  formatCurrency,
  formatFuelConsumption,
  isInCurrentMonth,
} from "@/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import { format } from "date-fns";
import { Trophy, Medal } from "lucide-react";

export default function Reports() {
  const vehicles = useStore((s) => s.vehicles);
  const fuelRecords = useStore((s) => s.fuelRecords);
  const maintenanceRecords = useStore((s) => s.maintenanceRecords);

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

  const fuelRankData = useMemo(() => {
    return vehicles
      .map((v) => ({
        plate: v.plateNumber,
        油耗: stats.fuelConsumptionByVehicle[v.id] || 0,
        driver: v.driverName,
      }))
      .filter((d) => d.油耗 > 0)
      .sort((a, b) => b.油耗 - a.油耗);
  }, [vehicles, stats]);

  const costRankData = useMemo(() => {
    return vehicles
      .map((v) => ({
        plate: v.plateNumber,
        油费: stats.fuelCostByVehicle[v.id] || 0,
        维修费: stats.maintenanceCostByVehicle[v.id] || 0,
        总成本:
          (stats.fuelCostByVehicle[v.id] || 0) +
          (stats.maintenanceCostByVehicle[v.id] || 0),
      }))
      .sort((a, b) => b.总成本 - a.总成本);
  }, [vehicles, stats]);

  const pieData = [
    { name: "油费", value: stats.totalFuelCost },
    { name: "维修费", value: stats.totalMaintenanceCost },
  ];

  const PIE_COLORS = ["#10b981", "#f59e0b"];
  const getRankColor = (index: number) => {
    if (index === 0) return "#f59e0b";
    if (index === 1) return "#94a3b8";
    if (index === 2) return "#b45309";
    return "#1e3a5f";
  };

  const currentMonth = format(new Date(), "yyyy年MM月");

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">
            {currentMonth} 统计报表
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            基于当月数据的油耗与成本分析
          </p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="card p-5 bg-gradient-to-br from-brand-700 to-brand-900 text-white">
          <p className="text-sm text-white/70">当月总运输成本</p>
          <p className="text-3xl font-bold font-mono mt-2">
            {formatCurrency(stats.totalCost)}
          </p>
        </div>
        <div className="card p-5 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white">
          <p className="text-sm text-white/70">当月油费支出</p>
          <p className="text-3xl font-bold font-mono mt-2">
            {formatCurrency(stats.totalFuelCost)}
          </p>
          <p className="text-xs text-white/60 mt-1">
            占比 {stats.totalCost > 0
              ? ((stats.totalFuelCost / stats.totalCost) * 100).toFixed(1)
              : 0}%
          </p>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-500 to-amber-700 text-white">
          <p className="text-sm text-white/70">当月维修支出</p>
          <p className="text-3xl font-bold font-mono mt-2">
            {formatCurrency(stats.totalMaintenanceCost)}
          </p>
          <p className="text-xs text-white/60 mt-1">
            占比 {stats.totalCost > 0
              ? ((stats.totalMaintenanceCost / stats.totalCost) * 100).toFixed(1)
              : 0}%
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">运营车辆数</p>
          <p className="text-3xl font-bold font-mono mt-2 text-slate-800">
            {vehicles.length}
            <span className="text-base font-normal text-slate-400 ml-1">辆</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">
            有数据 {fuelRankData.length} 辆
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Trophy className="w-5 h-5 text-amber-500" />
            <h3 className="font-semibold text-slate-800">百公里油耗排名</h3>
          </div>
          {fuelRankData.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-slate-400 text-sm">
              当月暂无足够油耗数据
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={fuelRankData}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                    unit=" L"
                  />
                  <YAxis
                    type="category"
                    dataKey="plate"
                    tick={{ fontSize: 12, fill: "#475569" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                    tickLine={false}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                    }}
                    formatter={(value: number) => [
                      `${value} L/100km`,
                      "百公里油耗",
                    ]}
                  />
                  <Bar dataKey="油耗" radius={[0, 6, 6, 0]} barSize={24}>
                    {fuelRankData.map((_, index) => (
                      <Cell key={index} fill={getRankColor(index)} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-4">成本构成</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                  formatter={(value: number) => [formatCurrency(value)]}
                />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  wrapperStyle={{ fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Medal className="w-5 h-5 text-brand-700" />
          <h3 className="font-semibold text-slate-800">月度运输成本排名</h3>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={costRankData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="plate"
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#94a3b8" }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
                tickFormatter={(v) => `¥${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                }}
                formatter={(value: number) => [formatCurrency(value)]}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="油费"
                stackId="cost"
                fill="#10b981"
                radius={[0, 0, 0, 0]}
              />
              <Bar
                dataKey="维修费"
                stackId="cost"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">单车成本明细</h3>
        </div>
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50">
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                排名
              </th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                车牌号
              </th>
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                司机
              </th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                百公里油耗
              </th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                油费
              </th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                维修费
              </th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                总成本
              </th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                成本占比
              </th>
            </tr>
          </thead>
          <tbody>
            {costRankData.map((row, index) => {
              const v = vehicles.find((vv) => vv.plateNumber === row.plate);
              const pct =
                stats.totalCost > 0
                  ? ((row.总成本 / stats.totalCost) * 100).toFixed(1)
                  : 0;
              return (
                <tr
                  key={row.plate}
                  className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50"
                >
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                        index === 0
                          ? "bg-amber-100 text-amber-700"
                          : index === 1
                          ? "bg-slate-200 text-slate-600"
                          : index === 2
                          ? "bg-orange-100 text-orange-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {index + 1}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono font-medium text-slate-800">
                    {row.plate}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {v?.driverName || "--"}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-emerald-600">
                    {formatFuelConsumption(stats.fuelConsumptionByVehicle[v?.id || ""])}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-700">
                    {formatCurrency(row.油费)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-slate-700">
                    {formatCurrency(row.维修费)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-slate-800">
                    {formatCurrency(row.总成本)}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-600 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-500 font-mono w-12 text-right">
                        {pct}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
