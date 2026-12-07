const MONTHS = [
  "января",
  "февраля",
  "марта",
  "апреля",
  "мая",
  "июня",
  "июля",
  "августа",
  "сентября",
  "октября",
  "ноября",
  "декабря",
];

export function formatBlogDate(value?: string | null, withYear = true): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.getDate();
  const month = MONTHS[date.getMonth()];
  return withYear ? `${day} ${month} ${date.getFullYear()}` : `${day} ${month}`;
}

export function formatBlogRelative(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.round(hours / 24);
  if (days === 1) return "вчера";
  if (days < 7) return `${days} дн назад`;
  return formatBlogDate(value, false);
}

export function postsCountLabel(count: number): string {
  const n = Math.abs(Number(count) || 0);
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} публикация`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} публикации`;
  return `${n} публикаций`;
}

export const MIN_PUBLIC_VIEWS = 50;

export function publicViewCount(count: number): number | null {
  const n = Math.abs(Number(count) || 0);
  return n >= MIN_PUBLIC_VIEWS ? n : null;
}

export function statusLabel(status?: string): string {
  switch (status) {
    case "draft":
      return "Черновик";
    case "pending":
      return "На проверке";
    case "published":
      return "Опубликовано";
    case "rejected":
      return "Отклонено";
    default:
      return status || "";
  }
}
