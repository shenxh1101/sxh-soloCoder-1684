import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from "date-fns";

export const formatCurrency = (amount: number): string => {
  return `¥${amount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const formatDate = (dateStr: string): string => {
  return format(parseISO(dateStr), "yyyy-MM-dd");
};

export const formatDateTime = (dateStr: string): string => {
  return format(parseISO(dateStr), "yyyy-MM-dd HH:mm");
};

export const formatMileage = (km: number): string => {
  return `${km.toLocaleString("zh-CN")} km`;
};

export const formatFuelConsumption = (fc: number | null): string => {
  if (fc === null || fc === undefined) return "--";
  return `${fc.toFixed(1)} L/100km`;
};

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
};

export const getMonthRange = (date: Date = new Date()) => {
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
};

export const isInCurrentMonth = (dateStr: string): boolean => {
  const { start, end } = getMonthRange();
  const date = parseISO(dateStr);
  return isWithinInterval(date, { start, end });
};

export const isInMonth = (dateStr: string, monthDate: Date): boolean => {
  const { start, end } = getMonthRange(monthDate);
  const date = parseISO(dateStr);
  return isWithinInterval(date, { start, end });
};

export const getMaintenanceTypeColor = (type: string): string => {
  switch (type) {
    case "常规保养":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "故障维修":
      return "bg-red-50 text-red-700 border-red-200";
    case "轮胎更换":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-slate-50 text-slate-700 border-slate-200";
  }
};

export const getMaintenanceTypeDotColor = (type: string): string => {
  switch (type) {
    case "常规保养":
      return "bg-emerald-500";
    case "故障维修":
      return "bg-red-500";
    case "轮胎更换":
      return "bg-amber-500";
    default:
      return "bg-slate-500";
  }
};
