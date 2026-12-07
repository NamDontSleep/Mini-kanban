import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowRight, Calendar, Pencil, Trash2 } from "lucide-react";
import {
  COLUMNS,
  PRIORITY_META,
  formatDueDate,
  getDueDateState,
} from "../utils/formatters.js";

export function TaskCardView({
  task,
  isOverlay = false,
  isDragging = false,
  onEdit,
  onDelete,
  onQuickAdvance,
}) {
  const priorityInfo = PRIORITY_META[task.priority] || PRIORITY_META.medium;
  const dueState = getDueDateState(task.due_date, task.status);
  const dueLabel = formatDueDate(task.due_date);
  const currentCol = COLUMNS.find((c) => c.id === task.status);

  return (
    <div
      className={[
        "task-card",
        task.status === "done" ? "is-done" : "",
        isDragging ? "is-dragging" : "",
        isOverlay ? "is-overlay" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={() => {
        if (!isOverlay && onEdit) onEdit(task);
      }}
    >
      <div className="task-card-top">
        <span className={`priority-badge ${task.priority}`}>
          {priorityInfo.label}
        </span>

        {!isOverlay && (
          <div
            className="task-card-actions"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="btn-icon"
              title="Chỉnh sửa"
              aria-label={`Chỉnh sửa ${task.title}`}
              onClick={() => onEdit?.(task)}
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              className="btn-icon danger"
              title="Xóa công việc"
              aria-label={`Xóa ${task.title}`}
              onClick={() => onDelete?.(task)}
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>

      <h3 className="task-title">{task.title}</h3>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      {(dueLabel || (!isOverlay && currentCol?.next)) && (
        <div className="task-card-footer">
          {dueLabel ? (
            <span
              className={`due-chip ${
                dueState === "overdue"
                  ? "overdue"
                  : dueState === "today"
                    ? "today"
                    : ""
              }`}
              title={
                dueState === "overdue"
                  ? "Đã quá hạn"
                  : dueState === "today"
                    ? "Đến hạn hôm nay"
                    : `Hạn chót: ${task.due_date}`
              }
            >
              <Calendar size={12} />
              <span>{dueLabel}</span>
            </span>
          ) : (
            <span className="due-chip muted">Không hạn chót</span>
          )}

          {!isOverlay && currentCol?.next && (
            <button
              type="button"
              className="quick-move-btn"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onQuickAdvance?.(task, currentCol.next);
              }}
              title={`Chuyển sang "${currentCol.nextLabel}"`}
            >
              <span>{currentCol.nextLabel}</span>
              <ArrowRight size={12} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function TaskCard({ task, onEdit, onDelete, onQuickAdvance }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `task-${task.id}`,
    data: { type: "task", task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCardView
        task={task}
        isDragging={isDragging}
        onEdit={onEdit}
        onDelete={onDelete}
        onQuickAdvance={onQuickAdvance}
      />
    </div>
  );
}
