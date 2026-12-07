import React from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import TaskCard from "./TaskCard.jsx";

export default function KanbanColumn({
  column,
  tasks,
  hasActiveFilter,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onQuickAdvance,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${column.id}`,
    data: { type: "column", status: column.id },
  });

  const itemIds = tasks.map((t) => `task-${t.id}`);

  return (
    <section
      ref={setNodeRef}
      className={`kanban-column ${isOver ? "is-over" : ""}`}
      aria-label={column.label}
    >
      <div className="column-header">
        <div className="column-title-wrap">
          <span className={`status-dot ${column.id}`} />
          <h2 className="column-title">{column.label}</h2>
          <span className="column-count">{tasks.length}</span>
        </div>
        <button
          type="button"
          className="btn-icon"
          onClick={() => onAddTask(column.id)}
          title={`Thêm vào "${column.label}"`}
          aria-label={`Thêm công việc vào ${column.label}`}
        >
          <Plus size={16} />
        </button>
      </div>

      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <div className="column-body">
          {tasks.length === 0 ? (
            <div className="column-empty">
              {hasActiveFilter
                ? "Không có công việc khớp bộ lọc"
                : "Kéo thả thẻ vào đây hoặc thêm mới"}
            </div>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
                onQuickAdvance={onQuickAdvance}
              />
            ))
          )}
        </div>
      </SortableContext>

      <button
        type="button"
        className="btn btn-ghost column-add-btn"
        onClick={() => onAddTask(column.id)}
      >
        <Plus size={15} />
        <span>Thêm công việc</span>
      </button>
    </section>
  );
}
