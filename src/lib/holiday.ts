// ¿Toca Navidad? La decoración (nieve, luces, colores), la música y los sonidos
// dependen de esto.

import type { Settings } from "./types";

/** Del 1 de diciembre al 6 de enero (Reyes), con la fecha local del equipo. */
export function isHolidaySeason(d: Date = new Date()): boolean {
  const month = d.getMonth();
  return month === 11 || (month === 0 && d.getDate() <= 6);
}

/** La decoración está activa según el ajuste: automática, siempre o nunca. */
export function holidayActive(ui: Settings["ui"] | null | undefined, d: Date = new Date()): boolean {
  if (!ui) return false;
  if (ui.holiday_mode === "on") return true;
  if (ui.holiday_mode === "off") return false;
  return isHolidaySeason(d);
}
