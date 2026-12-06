const dateFormatter = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFormatter = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** "31/12/2026" */
export function formatPromotionDate(date: Date): string {
  return dateFormatter.format(date);
}

/** "31/12/2026 a las 18:30" */
export function formatPromotionDateTime(date: Date): string {
  return `${dateFormatter.format(date)} a las ${timeFormatter.format(date)}`;
}

/** Tiempo que falta, corto: "2 d 4 h", "3 h 15 min", "12 min", "menos de 1 min". */
export function formatRemaining(milliseconds: number): string {
  const totalMinutes = Math.floor(milliseconds / 60_000);
  if (totalMinutes < 1) return 'menos de 1 min';
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return hours > 0 ? `${days} d ${hours} h` : `${days} d`;
  if (hours > 0) return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
  return `${minutes} min`;
}
