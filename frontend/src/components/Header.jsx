import React from "react";
import { Menu, Plus, Search, X } from "lucide-react";

export default function Header({
  board,
  totalTasks,
  completedTasks,
  searchQuery,
  priorityFilter,
  dueFilter,
  onSearchChange,
  onPriorityFilterChange,
  onDueFilterChange,
  onResetFilters,
  onAddTask,
  onOpenMobileMenu,
}) {
  const progress =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const hasActiveFilter =
    Boolean(searchQuery.trim()) || priorityFilter !== "all" || dueFilter !== "all";

  return (
    <header className="workspace-header">
      <div className="header-top">
        <div className="header-title-wrap">
          <button
            type="button"
            className="btn-icon menu-trigger"
            onClick={onOpenMobileMenu}
            aria-label="Mở danh sách bảng"
          >
            <Menu size={20} />
          </button>
          <div>
            <div className="board-heading-row">
              <span
                className="board-dot"
                style={{
                  backgroundColor: board?.color || "#0F172A",
                  width: 10,
                  height: 10,
                }}
              />
              <h1 className="board-heading">{board?.name || "Bảng công việc"}</h1>
              <div className="progress-pill" title="Tiến độ hoàn thành bảng hiện tại">
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <span>
                  {completedTasks}/{totalTasks} ({progress}%)
                </span>
              </div>
            </div>
            {board?.description && (
              <p className="board-description">{board.description}</p>
            )}
          </div>
        </div>

        <button type="button" className="btn btn-primary" onClick={onAddTask}>
          <Plus size={16} />
          <span>Thêm công việc</span>
        </button>
      </div>

      <div className="header-toolbar">
        <div className="filter-group">
          <div className="search-box">
            <Search size={15} className="search-icon" />
            <input
              type="text"
              className="input search-input"
              placeholder="Tìm kiếm công việc..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn-icon search-clear"
                onClick={() => onSearchChange("")}
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            className="select filter-select"
            value={priorityFilter}
            onChange={(e) => onPriorityFilterChange(e.target.value)}
            aria-label="Lọc theo độ ưu tiên"
          >
            <option value="all">Mọi độ ưu tiên</option>
            <option value="high">Ưu tiên cao</option>
            <option value="medium">Ưu tiên trung bình</option>
            <option value="low">Ưu tiên thấp</option>
          </select>

          <select
            className="select filter-select"
            value={dueFilter}
            onChange={(e) => onDueFilterChange(e.target.value)}
            aria-label="Lọc theo hạn chót"
          >
            <option value="all">Mọi hạn chót</option>
            <option value="overdue">Quá hạn</option>
            <option value="today">Hạn hôm nay</option>
            <option value="has_due">Có hạn chót</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onResetFilters}
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
