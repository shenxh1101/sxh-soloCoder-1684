import { useState, useMemo } from "react";
import { Plus, Trash2, Filter, Fuel as FuelIcon } from "lucide-react";
import { useStore } from "@/store";
import {
  formatCurrency,
  formatDate,
  formatMileage,
  formatFuelConsumption,
} from "@/utils";
import Modal from "@/components/Modal";
import { format } from "date-fns";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { cn } from "@/lib/utils";

export default function Fuel() {
  const vehicles = useStore((s) => s.vehicles);
  const fuelRecords = useStore((s) => s.fuelRecords);
  const addFuelRecord = useStore((s) => s.addFuelRecord);
  const deleteFuelRecord = useStore((s) => s.deleteFuelRecord);

  const [showModal, setShowModal] = useState(false);
  const [filterVehicle, setFilterVehicle] = useState("all");
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState({
    vehicleId: "",
    date: format(new Date(), "yyyy-MM-dd"),
    liters: 0,
    amount: 0,
    mileage: 0,
    notes: "",
  });

  const selectedVehicle = vehicles.find((v) => v.id === formData.vehicleId);
  const lastFuelRecord = formData.vehicleId
    ? fuelRecords
        .filter((r) => r.vehicleId === formData.vehicleId)
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0]
    : null;

  const filteredRecords = useMemo(() => {
    let records = [...fuelRecords];
    if (filterVehicle !== "all") {
      records = records.filter((r) => r.vehicleId === filterVehicle);
    }
    return records.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [fuelRecords, filterVehicle]);

  const chartData = useMemo(() => {
    const records = [...fuelRecords].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const byDate: Record<string, Record<string, number>> = {};
    records.forEach((r) => {
      if (r.fuelConsumption === null) return;
      const date = formatDate(r.date);
      const v = vehicles.find((vv) => vv.id === r.vehicleId);
      if (!v) return;
      if (!byDate[date]) byDate[date] = {};
      byDate[date][v.plateNumber] = r.fuelConsumption;
    });

    return Object.entries(byDate).map(([date, data]) => ({
      date,
      ...data,
    }));
  }, [fuelRecords, vehicles]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formData.vehicleId) return;

    const result = addFuelRecord({
      vehicleId: formData.vehicleId,
      date: new Date(formData.date).toISOString(),
      liters: Number(formData.liters),
      amount: Number(formData.amount),
      mileage: Number(formData.mileage),
      notes: formData.notes || undefined,
    });

    if (result.success) {
      setShowModal(false);
      setFormData({
        vehicleId: "",
        date: format(new Date(), "yyyy-MM-dd"),
        liters: 0,
        amount: 0,
        mileage: 0,
        notes: "",
      });
    } else {
      setFormError(result.error || "保存失败，请检查数据");
    }
  };

  const colors = [
    "#1e3a5f",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#06b6d4",
  ];

  const totalLiters = filteredRecords.reduce((s, r) => s + r.liters, 0);
  const totalAmount = filteredRecords.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              className="input w-44"
              value={filterVehicle}
              onChange={(e) => setFilterVehicle(e.target.value)}
            >
              <option value="all">全部车辆</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" />
          录入加油记录
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-sm text-slate-500">加油次数</p>
          <p className="text-2xl font-bold font-mono text-slate-800 mt-1.5">
            {filteredRecords.length}
            <span className="text-sm font-normal text-slate-400 ml-1">次</span>
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">累计加油量</p>
          <p className="text-2xl font-bold font-mono text-slate-800 mt-1.5">
            {totalLiters.toFixed(1)}
            <span className="text-sm font-normal text-slate-400 ml-1">L</span>
          </p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-slate-500">累计油费</p>
          <p className="text-2xl font-bold font-mono text-slate-800 mt-1.5">
            {formatCurrency(totalAmount)}
          </p>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800">油耗趋势对比</h3>
          <span className="text-xs text-slate-400">单位：L/100km</span>
        </div>
        {chartData.length < 2 ? (
          <div className="h-72 flex items-center justify-center text-slate-400 text-sm">
            数据不足
          </div>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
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
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                  }}
                  formatter={(value: number) => [`${value} L/100km`]}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {vehicles.map((v, i) => (
                  <Line
                    key={v.id}
                    type="monotone"
                    dataKey={v.plateNumber}
                    stroke={colors[i % colors.length]}
                    strokeWidth={2}
                    dot={{ r: 3, fill: colors[i % colors.length] }}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                日期
              </th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                车辆
              </th>
              <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                加油量
              </th>
              <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                金额
              </th>
              <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                单价
              </th>
              <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                当前里程
              </th>
              <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                百公里油耗
              </th>
              <th className="text-center px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-16 text-center text-slate-400"
                >
                  暂无加油记录
                </td>
              </tr>
            ) : (
              filteredRecords.map((r) => {
                const v = vehicles.find((vv) => vv.id === r.vehicleId);
                const pricePerLiter = r.liters > 0 ? r.amount / r.liters : 0;
                const isAbnormal =
                  r.fuelConsumption !== null &&
                  (r.fuelConsumption > 30 || r.fuelConsumption < 3);
                return (
                  <tr
                    key={r.id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50"
                  >
                    <td className="px-5 py-3.5 font-mono text-sm text-slate-600">
                      {formatDate(r.date)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-brand-50 flex items-center justify-center">
                          <FuelIcon className="w-3.5 h-3.5 text-brand-700" />
                        </div>
                        <span className="font-mono text-sm text-slate-700">
                          {v?.plateNumber || "--"}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm text-slate-700">
                      {r.liters.toFixed(1)} L
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-slate-800">
                      {formatCurrency(r.amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm text-slate-500">
                      ¥{pricePerLiter.toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm text-slate-600">
                      {formatMileage(r.mileage)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {r.fuelConsumption === null ? (
                        <span className="text-xs text-slate-400">基准</span>
                      ) : (
                        <span
                          className={cn(
                            "font-mono text-sm font-medium",
                            isAbnormal
                              ? "text-red-600"
                              : "text-emerald-600"
                          )}
                        >
                          {formatFuelConsumption(r.fuelConsumption)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-center">
                      <button
                        onClick={() => {
                          if (window.confirm("确定删除该加油记录？")) {
                            deleteFuelRecord(r.id);
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setFormError("");
        }}
        title="录入加油记录"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {formError}
            </div>
          )}

          {selectedVehicle && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 font-medium">
                {selectedVehicle.plateNumber} - {selectedVehicle.driverName}
              </p>
              <div className="flex gap-4 mt-1 text-xs text-blue-600">
                <span>
                  当前里程：
                  <span className="font-mono font-semibold">
                    {selectedVehicle.currentMileage.toLocaleString()} km
                  </span>
                </span>
                {lastFuelRecord && (
                  <span>
                    上次加油：
                    <span className="font-mono font-semibold">
                      {lastFuelRecord.mileage.toLocaleString()} km
                    </span>
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">选择车辆 *</label>
              <select
                required
                className="input"
                value={formData.vehicleId}
                onChange={(e) =>
                  setFormData({ ...formData, vehicleId: e.target.value })
                }
              >
                <option value="">请选择车辆</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} - {v.model}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">加油日期 *</label>
              <input
                type="date"
                required
                className="input"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">加油量（升）*</label>
              <input
                type="number"
                required
                step="0.1"
                min="0"
                className="input font-mono"
                placeholder="0.0"
                value={formData.liters || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    liters: Number(e.target.value),
                  })
                }
              />
            </div>
            <div>
              <label className="label">加油金额（元）*</label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                className="input font-mono"
                placeholder="0.00"
                value={formData.amount || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    amount: Number(e.target.value),
                  })
                }
              />
            </div>
          </div>
          <div>
            <label className="label">当前里程数（公里）*</label>
            <input
              type="number"
              required
              min="0"
              className={cn(
                "input font-mono",
                selectedVehicle &&
                  formData.mileage > 0 &&
                  formData.mileage < selectedVehicle.currentMileage &&
                  "border-red-400 focus:border-red-500 focus:ring-red-200"
              )}
              placeholder="0"
              value={formData.mileage || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  mileage: Number(e.target.value),
                })
              }
            />
            <p
              className={cn(
                "text-xs mt-1",
                selectedVehicle &&
                  formData.mileage > 0 &&
                  formData.mileage < selectedVehicle.currentMileage
                  ? "text-red-600"
                  : "text-slate-400"
              )}
            >
              {selectedVehicle &&
              formData.mileage > 0 &&
              formData.mileage < selectedVehicle.currentMileage
                ? `⚠️ 里程数必须大于车辆当前里程 ${selectedVehicle.currentMileage.toLocaleString()} km`
                : "系统将根据上一次记录自动计算百公里油耗"}
            </p>
          </div>
          <div>
            <label className="label">备注</label>
            <textarea
              className="input resize-none h-20"
              placeholder="可选，填写加油站名称等信息"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
            />
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setShowModal(false)}
            >
              取消
            </button>
            <button type="submit" className="btn-primary">
              提交记录
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
