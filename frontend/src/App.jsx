import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FolderPlus, Menu } from "lucide-react";
import { api } from "./api/client.js";
import { useAuth } from "./context/AuthContext.jsx";
import { getDueDateState } from "./utils/formatters.js";
import AuthPage from "./components/AuthPage.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";
import KanbanBoard from "./components/KanbanBoard.jsx";
import TaskModal from "./components/TaskModal.jsx";
import BoardModal from "./components/BoardModal.jsx";
import ConfirmModal from "./components/ConfirmModal.jsx";

function syncBoardCounts(boards, boardId, tasks) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "done").length;
  return boards.map((b) =>
    b.id === boardId
      ? { ...b, total_tasks: total, completed_tasks: completed }
      : b
  );
}

export default function App() {
  const { user, loading: authLoading, logout } = useAuth();

  const [boards, setBoards] = useState([]);
  const [activeBoardId, setActiveBoardId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [boardsLoading, setBoardsLoading] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [dueFilter, setDueFilter] = useState("all");

  // Modals
  const [taskModal, setTaskModal] = useState({
    open: false,
    task: null,
    defaultStatus: "todo",
  });
  const [boardModal, setBoardModal] = useState({ open: false, board: null });
  const [confirmState, setConfirmState] = useState({
    open: false,
    type: null,
    target: null,
    loading: false,
  });

  // Toast
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  // Load boards on login
  useEffect(() => {
    if (!user) {
      setBoards([]);
      setActiveBoardId(null);
      setTasks([]);
      return;
    }

    let cancelled = false;
    setBoardsLoading(true);
    api
      .listBoards()
      .then((list) => {
        if (cancelled) return;
        setBoards(list);
        if (list.length > 0) {
          setActiveBoardId((prev) =>
            list.some((b) => b.id === prev) ? prev : list[0].id
          );
        } else {
          setActiveBoardId(null);
          setTasks([]);
        }
      })
      .catch((err) => {
        if (!cancelled) showToast(err.message, "error");
      })
      .finally(() => {
        if (!cancelled) setBoardsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, showToast]);

  // Load tasks when active board changes
  useEffect(() => {
    if (!user || !activeBoardId) {
      setTasks([]);
      return;
    }

    let cancelled = false;
    setTasksLoading(true);
    api
      .getBoard(activeBoardId)
      .then((detail) => {
        if (cancelled) return;
        setTasks(detail.tasks || []);
        setBoards((prev) => syncBoardCounts(prev, activeBoardId, detail.tasks || []));
      })
      .catch((err) => {
        if (!cancelled) showToast(err.message, "error");
      })
      .finally(() => {
        if (!cancelled) setTasksLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, activeBoardId, showToast]);

  const activeBoard = useMemo(
    () => boards.find((b) => b.id === activeBoardId) || null,
    [boards, activeBoardId]
  );

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    priorityFilter !== "all" ||
    dueFilter !== "all";

  const filterPredicate = useCallback(
    (task) => {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const inTitle = (task.title || "").toLowerCase().includes(q);
        const inDesc = (task.description || "").toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }
      if (dueFilter !== "all") {
        const dueState = getDueDateState(task.due_date, task.status);
        if (dueFilter === "overdue" && dueState !== "overdue") return false;
        if (dueFilter === "today" && dueState !== "today") return false;
        if (dueFilter === "has_due" && !task.due_date) return false;
      }
      return true;
    },
    [searchQuery, priorityFilter, dueFilter]
  );

  // Board handlers
  const handleSaveBoard = async (payload) => {
    if (boardModal.board) {
      const updated = await api.updateBoard(boardModal.board.id, payload);
      setBoards((prev) =>
        prev.map((b) => (b.id === updated.id ? updated : b))
      );
      showToast("Đã cập nhật bảng công việc.");
    } else {
      const created = await api.createBoard(payload);
      setBoards((prev) => [...prev, created]);
      setActiveBoardId(created.id);
      setTasks([]);
      showToast("Đã tạo bảng mới.");
    }
  };

  // Task handlers
  const handleSaveTask = async (payload) => {
    if (!activeBoardId) return;

    if (taskModal.task) {
      const updated = await api.updateTask(taskModal.task.id, payload);
      setTasks((prev) => {
        const next = prev.map((t) => (t.id === updated.id ? updated : t));
        setBoards((b) => syncBoardCounts(b, activeBoardId, next));
        return next;
      });
      showToast("Đã lưu thay đổi công việc.");
    } else {
      const created = await api.createTask(activeBoardId, payload);
      setTasks((prev) => {
        const next = [...prev, created];
        setBoards((b) => syncBoardCounts(b, activeBoardId, next));
        return next;
      });
      showToast("Đã thêm công việc mới.");
    }
  };

  const handleCommitMove = async (taskId, targetStatus, targetPosition, optimisticTasks) => {
    const previousTasks = tasks;
    setTasks(optimisticTasks);
    setBoards((prev) => syncBoardCounts(prev, activeBoardId, optimisticTasks));

    try {
      await api.moveTask(taskId, {
        status: targetStatus,
        position: targetPosition,
      });
    } catch (err) {
      setTasks(previousTasks);
      setBoards((prev) => syncBoardCounts(prev, activeBoardId, previousTasks));
      showToast(err.message || "Không thể di chuyển công việc.", "error");
    }
  };

  const handleQuickAdvance = async (task, nextStatus) => {
    const destCount = tasks.filter(
      (t) => t.status === nextStatus && t.id !== task.id
    ).length;

    const remaining = tasks.filter((t) => t.id !== task.id);
    const updatedTask = { ...task, status: nextStatus, position: destCount };
    const optimistic = [...remaining, updatedTask];
    await handleCommitMove(task.id, nextStatus, destCount, optimistic);
  };

  // Confirm delete handler
  const handleConfirmDelete = async () => {
    const { type, target } = confirmState;
    if (!target) return;

    setConfirmState((prev) => ({ ...prev, loading: true }));
    try {
      if (type === "task") {
        await api.deleteTask(target.id);
        setTasks((prev) => {
          const next = prev.filter((t) => t.id !== target.id);
          setBoards((b) => syncBoardCounts(b, activeBoardId, next));
          return next;
        });
        showToast("Đã xóa công việc.");
      } else if (type === "board") {
        await api.deleteBoard(target.id);
        setBoards((prev) => {
          const next = prev.filter((b) => b.id !== target.id);
          if (activeBoardId === target.id) {
            setActiveBoardId(next.length > 0 ? next[0].id : null);
          }
          return next;
        });
        showToast("Đã xóa bảng công việc.");
      }
      setConfirmState({ open: false, type: null, target: null, loading: false });
    } catch (err) {
      showToast(err.message || "Xóa thất bại.", "error");
      setConfirmState((prev) => ({ ...prev, loading: false }));
    }
  };

  if (authLoading) {
    return (
      <div className="center-state" style={{ minHeight: "100vh" }}>
        <div className="spinner" />
        <p>Đang tải không gian làm việc...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const completedCount = tasks.filter((t) => t.status === "done").length;

  return (
    <div className="app-layout">
      <Sidebar
        user={user}
        boards={boards}
        activeBoardId={activeBoardId}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectBoard={(id) => {
          setActiveBoardId(id);
          setSearchQuery("");
          setPriorityFilter("all");
          setDueFilter("all");
        }}
        onCreateBoard={() => setBoardModal({ open: true, board: null })}
        onEditBoard={(board) => setBoardModal({ open: true, board })}
        onDeleteBoard={(board) =>
          setConfirmState({
            open: true,
            type: "board",
            target: board,
            loading: false,
          })
        }
        onLogout={logout}
      />

      <main className="workspace-main">
        {boardsLoading ? (
          <div className="center-state">
            <div className="spinner" />
            <p>Đang tải danh sách bảng...</p>
          </div>
        ) : !activeBoard ? (
          <div className="center-state">
            <button
              type="button"
              className="btn-icon menu-trigger"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
            >
              <Menu size={20} />
            </button>
            <FolderPlus size={36} strokeWidth={1.5} color="#94a3b8" />
            <h2>Chưa có bảng công việc nào</h2>
            <p>
              Tạo bảng đầu tiên để sắp xếp đầu việc theo trạng thái Cần làm, Đang
              làm và Hoàn thành.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setBoardModal({ open: true, board: null })}
            >
              Tạo bảng đầu tiên
            </button>
          </div>
        ) : (
          <>
            <Header
              board={activeBoard}
              totalTasks={tasks.length}
              completedTasks={completedCount}
              searchQuery={searchQuery}
              priorityFilter={priorityFilter}
              dueFilter={dueFilter}
              onSearchChange={setSearchQuery}
              onPriorityFilterChange={setPriorityFilter}
              onDueFilterChange={setDueFilter}
              onResetFilters={() => {
                setSearchQuery("");
                setPriorityFilter("all");
                setDueFilter("all");
              }}
              onAddTask={() =>
                setTaskModal({ open: true, task: null, defaultStatus: "todo" })
              }
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
            />

            {tasksLoading ? (
              <div className="center-state">
                <div className="spinner" />
                <p>Đang tải công việc...</p>
              </div>
            ) : (
              <KanbanBoard
                tasks={tasks}
                filterPredicate={filterPredicate}
                hasActiveFilter={hasActiveFilter}
                onCommitMove={handleCommitMove}
                onAddTask={(status) =>
                  setTaskModal({ open: true, task: null, defaultStatus: status })
                }
                onEditTask={(task) =>
                  setTaskModal({
                    open: true,
                    task,
                    defaultStatus: task.status,
                  })
                }
                onDeleteTask={(task) =>
                  setConfirmState({
                    open: true,
                    type: "task",
                    target: task,
                    loading: false,
                  })
                }
                onQuickAdvance={handleQuickAdvance}
              />
            )}
          </>
        )}
      </main>

      <TaskModal
        isOpen={taskModal.open}
        initialTask={taskModal.task}
        defaultStatus={taskModal.defaultStatus}
        onClose={() =>
          setTaskModal((prev) => ({ ...prev, open: false, task: null }))
        }
        onSubmit={handleSaveTask}
      />

      <BoardModal
        isOpen={boardModal.open}
        initialBoard={boardModal.board}
        onClose={() => setBoardModal({ open: false, board: null })}
        onSubmit={handleSaveBoard}
      />

      <ConfirmModal
        isOpen={confirmState.open}
        title={
          confirmState.type === "board"
            ? "Xóa bảng công việc?"
            : "Xóa công việc?"
        }
        message={
          confirmState.type === "board"
            ? `Bảng "${confirmState.target?.name}" và toàn bộ công việc bên trong sẽ bị xóa vĩnh viễn.`
            : `Bạn có chắc muốn xóa công việc "${confirmState.target?.title}" không?`
        }
        loading={confirmState.loading}
        onClose={() =>
          setConfirmState({ open: false, type: null, target: null, loading: false })
        }
        onConfirm={handleConfirmDelete}
      />

      {toasts.length > 0 && (
        <div className="toast-container" role="status" aria-live="polite">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`toast ${toast.type === "error" ? "error" : ""}`}
            >
              {toast.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
