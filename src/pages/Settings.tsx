import { useState } from "react";
import { useStore } from "@/store";
import { formatMileage } from "@/utils";
import { Settings as SettingsIcon, Save, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Settings() {
  const vehicles = useStore((s) => s.vehicles);
  const settings = useStore((s) => s.maintenanceSettings);
  const updateSetting = useStore((s) => s.updateMaintenanceSetting);
  const resetData = useStore((s) => s.resetData);

  const [localSettings, setLocalSettings] = useState(() => {
    const map: Record<string, { intervalKm: number; enabled: boolean }> = {};
    settings.forEach((s) => {
      map[s.vehicleId] = {
        intervalKm: s.intervalKm,
        enabled: s.enabled,
      };
    });
    return map;
  });

  const handleSave = (vehicleId: string) => {
    const s = localSettings[vehicleId];
    if (s) {
      updateSetting(vehicleId, s);
    }
  };

  const handleReset = () => {
    if (
      window.confirm(
        "确定要重置所有数据吗？这将恢复为初始示例数据，所有修改将丢失。"
      )
    ) {
      resetData();
      alert("数据已重置");
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-10 h-10 rounded-xl bg-brand-50 flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-brand-700" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800">保养提醒设置</h3>
            <p className="text-sm text-slate-500 mt-0.5">
              为每辆车设置保养里程间隔，系统将自动计算下次保养时间并推送提醒
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {vehicles.map((v) => {
            const s = settings.find((ss) => ss.vehicleId === v.id);
            const local = localSettings[v.id] || {
              intervalKm: 5000,
              enabled: true,
            };
            const nextKm = (s?.lastMaintenanceKm || v.initialMileage) + local.intervalKm;
            const remaining = nextKm - v.currentMileage;

            return (
              <div
                key={v.id}
                className={cn(
                  "p-4 rounded-xl border transition-all",
                  local.enabled
                    ? "bg-white border-slate-200"
                    : "bg-slate-50 border-slate-100"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 flex items-center justify-center">
                      <span className="text-xs font-bold font-mono text-brand-700">
                        {v.plateNumber.slice(-3)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-slate-800 font-mono">
                        {v.plateNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        {v.model} · {v.driverName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <p className="text-xs text-slate-400">当前里程</p>
                      <p className="text-sm font-mono font-medium text-slate-700">
                        {formatMileage(v.currentMileage)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">上次保养里程</p>
                      <p className="text-sm font-mono font-medium text-slate-700">
                        {formatMileage(s?.lastMaintenanceKm || v.initialMileage)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">下次保养里程</p>
                      <p
                        className={cn(
                          "text-sm font-mono font-semibold",
                          remaining <= 0
                            ? "text-red-600"
                            : remaining <= 500
                            ? "text-amber-600"
                            : "text-emerald-600"
                        )}
                      >
                        {formatMileage(nextKm)}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div>
                        <p className="text-xs text-slate-400 mb-1">
                          间隔里程（公里）
                        </p>
                        <input
                          type="number"
                          min="1000"
                          step="500"
                          disabled={!local.enabled}
                          className="input w-32 font-mono text-sm"
                          value={local.intervalKm}
                          onChange={(e) =>
                            setLocalSettings({
                              ...localSettings,
                              [v.id]: {
                                ...local,
                                intervalKm: Number(e.target.value),
                              },
                            })
                          }
                        />
                      </div>

                      <label className="relative inline-flex items-center cursor-pointer mt-6">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={local.enabled}
                          onChange={(e) =>
                            setLocalSettings({
                              ...localSettings,
                              [v.id]: {
                                ...local,
                                enabled: e.target.checked,
                              },
                            })
                          }
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                      </label>

                      <button
                        className="btn-primary mt-6 !py-1.5 !px-3 text-xs"
                        onClick={() => handleSave(v.id)}
                      >
                        <Save className="w-3.5 h-3.5" />
                        保存
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-800">数据管理</h3>
              <p className="text-sm text-slate-500 mt-0.5">
                重置所有数据为初始示例数据
              </p>
            </div>
          </div>
          <button className="btn-danger" onClick={handleReset}>
            <RefreshCw className="w-4 h-4" />
            重置数据
          </button>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-4">说明</h3>
        <div className="space-y-2 text-sm text-slate-600">
          <p>
            <span className="font-medium text-slate-700">保养提醒规则：</span>
          </p>
          <ul className="list-disc list-inside space-y-1 text-slate-500 ml-2">
            <li>
              系统根据「上次保养里程」和「保养间隔里程」自动计算下次保养里程
            </li>
            <li>
              剩余里程 ≤ 500 公里时，显示黄色警告
            </li>
            <li>
              剩余里程 ≤ 0 公里（已超出），显示红色警告
            </li>
            <li>
              每次提交「常规保养」类型的维修记录时，系统将自动更新该车辆的「上次保养里程」
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
