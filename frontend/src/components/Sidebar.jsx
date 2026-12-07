import React from "react";
import { KanbanSquare, LogOut, Pencil, Plus, Trash2, X } from "lucide-react";
import { getInitials } from "../utils/formatters.js";

export default function Sidebar({
  user,
  boards,
  activeBoardId,
  mobileOpen,
  onCloseMobile,
  onSelectBoard,
  onCreateBoard,
  onEditBoard,
  onDeleteBoard,
  onLogout,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? "open" : ""}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark">
              <KanbanSquare size={16} strokeWidth={2.2} />
            </span>
            <span className="brand-name">TaskFlow</span>
          </div>
          <button
            type="button"
            className="btn-icon sidebar-close"
            onClick={onCloseMobile}
            aria-label="Đóng thanh bên"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-title">Bảng của tôi</span>
            <button
              type="button"
              className="btn-icon"
              onClick={onCreateBoard}
              title="Tạo bảng mới"
              aria-label="Tạo bảng mới"
            >
              <Plus size={16} />
            </button>
          </div>

          {boards.length === 0 ? (
            <div className="sidebar-empty">
              Chưa có bảng nào. Bấm dấu + để tạo bảng đầu tiên.
            </div>
          ) : (
            <div className="board-list">
              {boards.map((board) => {
                const isActive = board.id === activeBoardId;
                return (
                  <div
                    key={board.id}
                    className={`board-item ${isActive ? "active" : ""}`}
                    onClick={() => {
                      onSelectBoard(board.id);
                      onCloseMobile();
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectBoard(board.id);
                        onCloseMobile();
                      }
                    }}
                  >
                    <div className="board-item-main">
                      <span
                        className="board-dot"
                        style={{ backgroundColor: board.color || "#0F172A" }}
                      />
                      <span className="board-item-name" title={board.name}>
                        {board.name}
                      </span>
                    </div>

                    <div className="board-item-meta">
                      <span className="board-count">
                        {board.completed_tasks}/{board.total_tasks}
                      </span>
                      <div
                        className="board-item-actions"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn-icon"
                          title="Chỉnh sửa bảng"
                          aria-label={`Chỉnh sửa bảng ${board.name}`}
                          onClick={() => onEditBoard(board)}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn-icon danger"
                          title="Xóa bảng"
                          aria-label={`Xóa bảng ${board.name}`}
                          onClick={() => onDeleteBoard(board)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="user-badge">
            <span className="user-avatar">{getInitials(user?.full_name)}</span>
            <div className="user-info">
              <div className="user-name" title={user?.full_name}>
                {user?.full_name}
              </div>
              <div className="user-email" title={user?.email}>
                {user?.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn-icon"
            onClick={onLogout}
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
    </>
  );
}
