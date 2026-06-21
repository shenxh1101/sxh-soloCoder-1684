import { useState, useMemo } from "react";
import { Plus, Trash2, Filter, Wrench } from "lucide-react";
import { useStore } from "@/store";
import {
  formatCurrency,
  formatDate,
  formatMileage,
  getMaintenanceTypeColor,
  getMaintenanceTypeDotColor,
} from "@/utils";
import Modal from "@/components/Modal";
import type { MaintenanceType } from "@/types";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const maintenanceTypes: MaintenanceType[] = [
  "常规保养",
  "故障维修",
  "轮胎更换",
  "其他",
];

export default function Maintenance() {
  const vehicles = useStore((s) => s.vehicles);
  const records = useStore((s) => s.maintenanceRecords);
  const maintenanceSettings = useStore((s) => s.maintenanceSettings);
  const addRecord = useStore((s) => s.addMaintenanceRecord);
  const deleteRecord = useStore((s) => s.deleteMaintenanceRecord);

  const [showModal, setShowModal] = useState(false);
  const [filterVehicle, setFilterVehicle] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [formError, setFormError] = useState("");
  const [formData, setFormData] = useState({
    vehicleId: "",
    date: format(new Date(), "yyyy-MM-dd"),
    type: "常规保养" as MaintenanceType,
    description: "",
    workshop: "",
    cost: 0,
    mileage: 0,
    notes: "",
  });

  const selectedVehicle = vehicles.find((v) => v.id === formData.vehicleId);
  const selectedSetting = formData.vehicleId
    ? maintenanceSettings.find((s) => s.vehicleId === formData.vehicleId)
    : null;
  const lastMaintRecord = formData.vehicleId
    ? records
        .filter((r) => r.vehicleId === formData.vehicleId)
        .sort(
          (a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        )[0]
    : null;

  const filteredRecords = useMemo(() => {
    let list = [...records];
    if (filterVehicle !== "all") {
      list = list.filter((r) => r.vehicleId === filterVehicle);
    }
    if (filterType !== "all") {
      list = list.filter((r) => r.type === filterType);
    }
    return list.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [records, filterVehicle, filterType]);

  const totalCost = filteredRecords.reduce((s, r) => s + r.cost, 0);
  const typeStats = useMemo(() => {
    const stats: Record<string, number> = {};
    filteredRecords.forEach((r) => {
      stats[r.type] = (stats[r.type] || 0) + r.cost;
    });
    return stats;
  }, [filteredRecords]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!formData.vehicleId) return;

    const result = addRecord({
      vehicleId: formData.vehicleId,
      date: new Date(formData.date).toISOString(),
      type: formData.type,
      description: formData.description,
      workshop: formData.workshop,
      cost: Number(formData.cost),
      mileage: Number(formData.mileage),
      notes: formData.notes || undefined,
    });

    if (result.success) {
      setShowModal(false);
      setFormData({
        vehicleId: "",
        date: format(new Date(), "yyyy-MM-dd"),
        type: "常规保养",
        description: "",
        workshop: "",
        cost: 0,
        mileage: 0,
        notes: "",
      });
    } else {
      setFormError(result.error || "保存失败，请检查数据");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              className="input w-40"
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
            <select
              className="input w-36"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">全部类型</option>
              {maintenanceTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus className="w-4 h-4" />
          提交维修记录
        </button>
      </div>

      <div className="grid grid-cols-5 gap-4">
        <div className="card p-5 col-span-2">
          <p className="text-sm text-slate-500">维修总费用</p>
          <p className="text-3xl font-bold font-mono text-slate-800 mt-2">
            {formatCurrency(totalCost)}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            共 {filteredRecords.length} 次维修记录
          </p>
        </div>
        {maintenanceTypes.map((t) => (
          <div key={t} className="card p-5">
            <div className="flex items-center gap-2 mb-2">
              <div
                className={cn(
                  "w-2.5 h-2.5 rounded-full",
                  getMaintenanceTypeDotColor(t)
                )}
              />
              <span className="text-xs text-slate-500">{t}</span>
            </div>
            <p className="text-lg font-bold font-mono text-slate-800">
              {formatCurrency(typeStats[t] || 0)}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-5">
        <div className="col-span-2 card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  日期
                </th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  车辆
                </th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  类型
                </th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  描述
                </th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  费用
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
                    colSpan={6}
                    className="px-5 py-16 text-center text-slate-400"
                  >
                    暂无维修记录
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => {
                  const v = vehicles.find((vv) => vv.id === r.vehicleId);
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
                          <div className="w-7 h-7 rounded-lg bg-amber-50 flex items-center justify-center">
                            <Wrench className="w-3.5 h-3.5 text-amber-600" />
                          </div>
                          <span className="font-mono text-sm text-slate-700">
                            {v?.plateNumber || "--"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            "badge border",
                            getMaintenanceTypeColor(r.type)
                          )}
                        >
                          {r.type}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="max-w-xs">
                          <p className="text-sm text-slate-700 truncate">
                            {r.description}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {r.workshop}
                          </p>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-slate-800">
                        {formatCurrency(r.cost)}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <button
                          onClick={() => {
                            if (window.confirm("确定删除该维修记录？")) {
                              deleteRecord(r.id);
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

        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-4">维修时间线</h3>
          {filteredRecords.length === 0 ? (
            <p className="text-center text-slate-400 py-8 text-sm">
              暂无维修记录
            </p>
          ) : (
            <div className="relative pl-6 space-y-5 max-h-[600px] overflow-auto pr-2">
              <div className="absolute left-2 top-1.5 bottom-1.5 w-0.5 bg-slate-200" />
              {filteredRecords.slice(0, 15).map((r) => {
                const v = vehicles.find((vv) => vv.id === r.vehicleId);
                return (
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
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/60">
                            {r.type}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            {v?.plateNumber}
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 font-mono">
                          {formatDate(r.date)}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{r.description}</p>
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/5">
                        <span className="text-xs text-slate-500">
                          {formatMileage(r.mileage)}
                        </span>
                        <span className="text-sm font-semibold text-slate-800 font-mono">
                          {formatCurrency(r.cost)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setFormError("");
        }}
        title="提交维修记录"
        size="lg"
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
              <div className="flex flex-wrap gap-4 mt-1 text-xs text-blue-600">
                <span>
                  当前里程：
                  <span className="font-mono font-semibold">
                    {selectedVehicle.currentMileage.toLocaleString()} km
                  </span>
                </span>
                {lastMaintRecord && (
                  <span>
                    上次维修：
                    <span className="font-mono font-semibold">
                      {lastMaintRecord.mileage.toLocaleString()} km
                    </span>
                  </span>
                )}
                {selectedSetting && formData.type === "常规保养" && (
                  <span>
                    上次保养：
                    <span className="font-mono font-semibold">
                      {selectedSetting.lastMaintenanceKm.toLocaleString()} km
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
              <label className="label">维修日期 *</label>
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
              <label className="label">维修类型 *</label>
              <select
                className="input"
                value={formData.type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    type: e.target.value as MaintenanceType,
                  })
                }
              >
                {maintenanceTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">维修厂名称 *</label>
              <input
                type="text"
                required
                className="input"
                placeholder="请输入维修厂名称"
                value={formData.workshop}
                onChange={(e) =>
                  setFormData({ ...formData, workshop: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="label">故障/项目描述 *</label>
            <textarea
              required
              className="input resize-none h-20"
              placeholder="请详细描述维修项目或故障情况"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">维修费用（元）*</label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                className="input font-mono"
                placeholder="0.00"
                value={formData.cost || ""}
                onChange={(e) =>
                  setFormData({ ...formData, cost: Number(e.target.value) })
                }
              />
            </div>
            <div>
              <label className="label">维修后里程数（公里）*</label>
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
                  : formData.type === "常规保养" && selectedSetting
                  ? `提交后将自动更新上次保养里程为 ${formData.mileage.toLocaleString() || "0"} km`
                  : "请输入维修完成时的里程数"}
              </p>
            </div>
          </div>
          <div>
            <label className="label">备注</label>
            <textarea
              className="input resize-none h-16"
              placeholder="可选"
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
