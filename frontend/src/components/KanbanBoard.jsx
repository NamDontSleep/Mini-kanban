import React, { useMemo, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { COLUMNS } from "../utils/formatters.js";
import KanbanColumn from "./KanbanColumn.jsx";
import { TaskCardView } from "./TaskCard.jsx";

function normalizeBoardTasks(tasks) {
  const result = [];
  for (const col of COLUMNS) {
    const colTasks = tasks
      .filter((t) => t.status === col.id)
      .sort((a, b) => a.position - b.position || a.id - b.id);
    colTasks.forEach((task, idx) => {
      result.push({ ...task, position: idx });
    });
  }
  return result;
}

function moveTaskInList(tasks, activeId, targetStatus, overTaskId = null) {
  const moving = tasks.find((t) => t.id === activeId);
  if (!moving) return tasks;

  const remaining = tasks.filter((t) => t.id !== activeId);
  const destList = remaining
    .filter((t) => t.status === targetStatus)
    .sort((a, b) => a.position - b.position || a.id - b.id);

  let insertIndex = destList.length;
  if (overTaskId !== null) {
    const overIdx = destList.findIndex((t) => t.id === overTaskId);
    if (overIdx !== -1) {
      insertIndex = overIdx;
    }
  }

  const updatedMoving = { ...moving, status: targetStatus };
  destList.splice(insertIndex, 0, updatedMoving);

  const others = remaining.filter((t) => t.status !== targetStatus);
  const combined = [
    ...others,
    ...destList.map((item, idx) => ({ ...item, position: idx })),
  ];
  return normalizeBoardTasks(combined);
}

export default function KanbanBoard({
  tasks,
  filterPredicate,
  hasActiveFilter,
  onCommitMove,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onQuickAdvance,
}) {
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [draftTasks, setDraftTasks] = useState(null);
  const originRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sourceTasks = draftTasks ?? tasks;

  const columnsData = useMemo(() => {
    const map = { todo: [], in_progress: [], done: [] };
    for (const task of sourceTasks) {
      if (filterPredicate(task) && map[task.status]) {
        map[task.status].push(task);
      }
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => a.position - b.position || a.id - b.id);
    }
    return map;
  }, [sourceTasks, filterPredicate]);

  const activeTask = useMemo(
    () => sourceTasks.find((t) => t.id === activeTaskId) || null,
    [sourceTasks, activeTaskId]
  );

  const handleDragStart = (event) => {
    const data = event.active.data.current;
    if (data?.type !== "task") return;
    const task = data.task;
    setActiveTaskId(task.id);
    setDraftTasks(normalizeBoardTasks(tasks));
    originRef.current = {
      id: task.id,
      status: task.status,
      position: task.position,
    };
  };

  const handleDragOver = (event) => {
    const { active, over } = event;
    if (!over || activeTaskId === null) return;

    const activeData = active.data.current;
    const overData = over.data.current;
    if (activeData?.type !== "task" || !overData) return;

    const targetStatus =
      overData.type === "column" ? overData.status : overData.task?.status;
    if (!targetStatus) return;

    const overTaskId = overData.type === "task" ? overData.task.id : null;
    if (overTaskId === activeTaskId) return;

    setDraftTasks((prev) => {
      if (!prev) return prev;
      const current = prev.find((t) => t.id === activeTaskId);
      if (!current) return prev;

      if (current.status === targetStatus && overTaskId === null) {
        return prev;
      }

      if (current.status === targetStatus && overTaskId !== null) {
        const colTasks = prev
          .filter((t) => t.status === targetStatus)
          .sort((a, b) => a.position - b.position || a.id - b.id);
        const oldIdx = colTasks.findIndex((t) => t.id === activeTaskId);
        const newIdx = colTasks.findIndex((t) => t.id === overTaskId);
        if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return prev;

        const reordered = [...colTasks];
        const [removed] = reordered.splice(oldIdx, 1);
        reordered.splice(newIdx, 0, removed);
        const others = prev.filter((t) => t.status !== targetStatus);
        return normalizeBoardTasks([
          ...others,
          ...reordered.map((item, idx) => ({ ...item, position: idx })),
        ]);
      }

      return moveTaskInList(prev, activeTaskId, targetStatus, overTaskId);
    });
  };

  const handleDragEnd = (event) => {
    const origin = originRef.current;
    let finalList = draftTasks;

    if (origin && finalList && event?.over) {
      const current = finalList.find((t) => t.id === origin.id);
      const overData = event.over.data?.current;
      if (
        current &&
        current.status === origin.status &&
        current.position === origin.position &&
        overData
      ) {
        const targetStatus =
          overData.type === "column" ? overData.status : overData.task?.status;
        const overTaskId = overData.type === "task" ? overData.task.id : null;
        if (targetStatus && overTaskId !== origin.id) {
          finalList = moveTaskInList(finalList, origin.id, targetStatus, overTaskId);
        }
      }
    }

    setActiveTaskId(null);
    setDraftTasks(null);
    originRef.current = null;

    if (!origin || !finalList) return;
    const movedTask = finalList.find((t) => t.id === origin.id);
    if (!movedTask) return;

    if (
      movedTask.status !== origin.status ||
      movedTask.position !== origin.position
    ) {
      onCommitMove(movedTask.id, movedTask.status, movedTask.position, finalList);
    }
  };

  const handleDragCancel = () => {
    setActiveTaskId(null);
    setDraftTasks(null);
    originRef.current = null;
  };

  return (
    <div className="board-canvas">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="kanban-grid">
          {COLUMNS.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={columnsData[column.id]}
              hasActiveFilter={hasActiveFilter}
              onAddTask={onAddTask}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
              onQuickAdvance={onQuickAdvance}
            />
          ))}
        </div>

        <DragOverlay dropAnimation={{ duration: 160, easing: "ease-out" }}>
          {activeTask ? <TaskCardView task={activeTask} isOverlay /> : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
