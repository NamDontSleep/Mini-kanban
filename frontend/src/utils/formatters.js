export const COLUMNS = [
  { id: "todo", label: "Cần làm", next: "in_progress", nextLabel: "Bắt đầu" },
  { id: "in_progress", label: "Đang làm", next: "done", nextLabel: "Hoàn thành" },
  { id: "done", label: "Hoàn thành", next: null, nextLabel: null },
];

export const PRIORITY_META = {
  high: { label: "Cao", order: 0 },
  medium: { label: "Trung bình", order: 1 },
  low: { label: "Thấp", order: 2 },
};

export const BOARD_COLORS = [
  { hex: "#0F172A", label: "Đen than" },
  { hex: "#2563EB", label: "Xanh dương" },
  { hex: "#059669", label: "Xanh ngọc" },
  { hex: "#D97706", label: "Hổ phách" },
  { hex: "#7C3AED", label: "Tím nhã" },
  { hex: "#E11D48", label: "Đỏ rượu" },
];

function getLocalTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDueDateState(dueDateStr, status) {
  if (!dueDateStr) return "none";
  if (status === "done") return "completed";
  const todayIso = getLocalTodayIso();
  if (dueDateStr < todayIso) return "overdue";
  if (dueDateStr === todayIso) return "today";
  return "upcoming";
}

export function formatDueDate(dueDateStr) {
  if (!dueDateStr) return null;
  const parts = dueDateStr.split("-");
  if (parts.length !== 3) return dueDateStr;
  const [year, month, day] = parts;
  const todayIso = getLocalTodayIso();
  if (dueDateStr === todayIso) return "Hôm nay";
  const currentYear = String(new Date().getFullYear());
  if (year === currentYear) {
    return `${day}/${month}`;
  }
  return `${day}/${month}/${year}`;
}

export function getInitials(fullName = "") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
