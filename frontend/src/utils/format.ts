// Las fechas ISO cortas se parsean localmente para evitar desfases de zona horaria.

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function parseISODate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayISO(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function calcAge(birthdate: string): number {
  const birth = parseISODate(birthdate);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

export function formatDateLong(isoDate: string): string {
  return new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long", year: "numeric" }).format(
    parseISODate(isoDate),
  );
}

export function formatDateShort(isoDate: string): string {
  const date = parseISODate(isoDate);
  const weekday = new Intl.DateTimeFormat("es-MX", { weekday: "long" }).format(date);
  const dayMonth = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "long" }).format(date);
  if (date.getFullYear() !== new Date().getFullYear()) {
    return `${weekday}, ${dayMonth} de ${date.getFullYear()}`;
  }
  return `${weekday}, ${dayMonth}`;
}

export function relativeDayLabel(isoDate: string): "Hoy" | "Mañana" | "Ayer" | null {
  const target = parseISODate(isoDate);
  const today = parseISODate(todayISO());
  const dayInMs = 24 * 60 * 60 * 1000;
  const diff = Math.round((target.getTime() - today.getTime()) / dayInMs);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  if (diff === -1) return "Ayer";
  return null;
}

export function formatMonthYear(isoDate: string): string {
  return new Intl.DateTimeFormat("es-MX", { month: "short", year: "numeric" }).format(parseISODate(isoDate));
}

export function formatDateTimeLong(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return isoDateTime;
  const datePart = new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${datePart} · ${timePart} h`;
}
