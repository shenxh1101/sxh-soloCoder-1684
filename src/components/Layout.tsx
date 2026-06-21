import { useMemo } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Truck,
  Fuel,
  Wrench,
  BarChart3,
  Settings,
  Truck as TruckIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useStore } from "@/store";
import { format } from "date-fns";

const navItems = [
  { to: "/", label: "仪表盘", icon: LayoutDashboard, end: true },
  { to: "/vehicles", label: "车辆档案", icon: Truck },
  { to: "/fuel", label: "油耗管理", icon: Fuel },
  { to: "/maintenance", label: "维修管理", icon: Wrench },
  { to: "/reports", label: "统计报表", icon: BarChart3 },
  { to: "/settings", label: "系统设置", icon: Settings },
];

export default function Layout() {
  const location = useLocation();
  const vehicles = useStore((s) => s.vehicles);
  const maintenanceSettings = useStore((s) => s.maintenanceSettings);

  const alertCount = useMemo(() => {
    let count = 0;
    vehicles.forEach((vehicle) => {
      const setting = maintenanceSettings.find(
        (s) => s.vehicleId === vehicle.id
      );
      if (!setting || !setting.enabled) return;
      const nextMaintenanceKm = setting.lastMaintenanceKm + setting.intervalKm;
      const remainingKm = nextMaintenanceKm - vehicle.currentMileage;
      if (remainingKm <= 500) count++;
    });
    return count;
  }, [vehicles, maintenanceSettings]);

  return (
    <div className="flex h-screen bg-slate-50">
      <aside className="w-60 bg-gradient-to-b from-brand-700 to-brand-900 text-white flex flex-col">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center">
              <TruckIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg">车队管家</h1>
              <p className="text-xs text-white/60">油耗维修管理系统</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive
                      ? "bg-white/15 text-white shadow-inner"
                      : "text-white/70 hover:bg-white/8 hover:text-white"
                  )
                }
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
                {item.to === "/" && alertCount > 0 && (
                  <span className="ml-auto bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                    {alertCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="text-xs text-white/50">
            {format(new Date(), "yyyy年MM月dd日")}
          </div>
          <div className="text-xs text-white/40 mt-1">
            共 {vehicles.length} 辆车在运营
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-800">
              {navItems.find((item) =>
                item.end
                  ? location.pathname === item.to
                  : location.pathname.startsWith(item.to)
              )?.label || "车队管家"}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-sm text-slate-500">
              欢迎回来，管理员
            </div>
            <div className="w-9 h-9 bg-brand-100 rounded-full flex items-center justify-center">
              <span className="text-brand-700 font-semibold text-sm">管</span>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 animate-fade-in">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
