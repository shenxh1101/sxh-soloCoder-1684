import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Edit2, Trash2, ChevronRight, User, Phone } from "lucide-react";
import { useStore } from "@/store";
import { formatMileage } from "@/utils";
import Modal from "@/components/Modal";
import type { Vehicle } from "@/types";

export default function Vehicles() {
  const navigate = useNavigate();
  const vehicles = useStore((s) => s.vehicles);
  const addVehicle = useStore((s) => s.addVehicle);
  const deleteVehicle = useStore((s) => s.deleteVehicle);
  const maintenanceSettings = useStore((s) => s.maintenanceSettings);

  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState({
    plateNumber: "",
    model: "",
    initialMileage: 0,
    driverName: "",
    driverPhone: "",
  });

  const updateVehicle = useStore((s) => s.updateVehicle);

  const filtered = vehicles.filter(
    (v) =>
      v.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.driverName.includes(search) ||
      v.model.includes(search)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingVehicle) {
      updateVehicle(editingVehicle.id, formData);
    } else {
      addVehicle(formData);
    }
    setShowModal(false);
    setEditingVehicle(null);
    setFormData({
      plateNumber: "",
      model: "",
      initialMileage: 0,
      driverName: "",
      driverPhone: "",
    });
  };

  const openEdit = (v: Vehicle) => {
    setEditingVehicle(v);
    setFormData({
      plateNumber: v.plateNumber,
      model: v.model,
      initialMileage: v.initialMileage,
      driverName: v.driverName,
      driverPhone: v.driverPhone,
    });
    setShowModal(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm("确定删除该车辆档案？相关加油和维修记录也将被删除。")) {
      deleteVehicle(id);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="搜索车牌号、司机、车型..."
            className="input pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingVehicle(null);
            setFormData({
              plateNumber: "",
              model: "",
              initialMileage: 0,
              driverName: "",
              driverPhone: "",
            });
            setShowModal(true);
          }}
        >
          <Plus className="w-4 h-4" />
          新增车辆
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-100">
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                车牌号
              </th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                车型
              </th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                当前里程
              </th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                所属司机
              </th>
              <th className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                保养设置
              </th>
              <th className="text-right px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-16 text-center text-slate-400"
                >
                  暂无车辆数据
                </td>
              </tr>
            ) : (
              filtered.map((v) => {
                const setting = maintenanceSettings.find(
                  (s) => s.vehicleId === v.id
                );
                return (
                  <tr
                    key={v.id}
                    className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors cursor-pointer group"
                    onClick={() => navigate(`/vehicles/${v.id}`)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-800">
                          {v.plateNumber}
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-slate-600">{v.model}</td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-slate-700">
                        {formatMileage(v.currentMileage)}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div>
                        <p className="text-slate-700">{v.driverName}</p>
                        <p className="text-xs text-slate-400">{v.driverPhone}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {setting?.enabled ? (
                        <span className="badge bg-emerald-50 text-emerald-700">
                          每 {setting.intervalKm.toLocaleString()} km
                        </span>
                      ) : (
                        <span className="badge bg-slate-100 text-slate-500">
                          未启用
                        </span>
                      )}
                    </td>
                    <td
                      className="px-5 py-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEdit(v)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-brand-600 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(v.id)}
                          className="p-2 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
          setEditingVehicle(null);
        }}
        title={editingVehicle ? "编辑车辆档案" : "新增车辆档案"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">车牌号 *</label>
              <input
                type="text"
                required
                className="input"
                placeholder="如：京A·12345"
                value={formData.plateNumber}
                onChange={(e) =>
                  setFormData({ ...formData, plateNumber: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">车型 *</label>
              <input
                type="text"
                required
                className="input"
                placeholder="如：东风天锦KR"
                value={formData.model}
                onChange={(e) =>
                  setFormData({ ...formData, model: e.target.value })
                }
              />
            </div>
          </div>
          <div>
            <label className="label">初始里程数（公里）*</label>
            <input
              type="number"
              required
              min="0"
              className="input font-mono"
              placeholder="0"
              value={formData.initialMileage || ""}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  initialMileage: Number(e.target.value),
                })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">
                <User className="w-3.5 h-3.5 inline mr-1" />
                司机姓名 *
              </label>
              <input
                type="text"
                required
                className="input"
                placeholder="请输入司机姓名"
                value={formData.driverName}
                onChange={(e) =>
                  setFormData({ ...formData, driverName: e.target.value })
                }
              />
            </div>
            <div>
              <label className="label">
                <Phone className="w-3.5 h-3.5 inline mr-1" />
                联系电话
              </label>
              <input
                type="tel"
                className="input"
                placeholder="请输入联系电话"
                value={formData.driverPhone}
                onChange={(e) =>
                  setFormData({ ...formData, driverPhone: e.target.value })
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setShowModal(false);
                setEditingVehicle(null);
              }}
            >
              取消
            </button>
            <button type="submit" className="btn-primary">
              {editingVehicle ? "保存修改" : "创建档案"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
