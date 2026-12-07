from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models import Board, Task, User
from app.schemas import TaskCreate, TaskMove, TaskOut, TaskPriority, TaskStatus, TaskUpdate

router = APIRouter(tags=["Công việc"])


def _get_owned_board(db: Session, board_id: int, user_id: int) -> Board:
    board = db.scalar(
        select(Board).where(Board.id == board_id, Board.owner_id == user_id)
    )
    if board is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy bảng công việc.",
        )
    return board


def _get_owned_task(db: Session, task_id: int, user_id: int) -> Task:
    task = db.scalar(
        select(Task)
        .join(Board, Task.board_id == Board.id)
        .where(Task.id == task_id, Board.owner_id == user_id)
    )
    if task is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Không tìm thấy công việc.",
        )
    return task


def _reindex_column(db: Session, board_id: int, col_status: str, exclude_id: int | None = None) -> list[Task]:
    stmt = (
        select(Task)
        .where(Task.board_id == board_id, Task.status == col_status)
        .order_by(Task.position.asc(), Task.id.asc())
    )
    items = [t for t in db.scalars(stmt).all() if t.id != exclude_id]
    for idx, item in enumerate(items):
        item.position = idx
    return items


@router.get("/api/boards/{board_id}/tasks", response_model=list[TaskOut])
def list_tasks(
    board_id: int,
    q: str | None = Query(default=None),
    task_status: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_owned_board(db, board_id, current_user.id)

    stmt = select(Task).where(Task.board_id == board_id)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(Task.title.ilike(pattern), Task.description.ilike(pattern))
        )
    if task_status is not None:
        stmt = stmt.where(Task.status == task_status)
    if priority is not None:
        stmt = stmt.where(Task.priority == priority)

    stmt = stmt.order_by(Task.position.asc(), Task.created_at.asc(), Task.id.asc())
    return list(db.scalars(stmt).all())


@router.post(
    "/api/boards/{board_id}/tasks",
    response_model=TaskOut,
    status_code=status.HTTP_201_CREATED,
)
def create_task(
    board_id: int,
    payload: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_owned_board(db, board_id, current_user.id)

    max_pos = db.scalar(
        select(func.max(Task.position)).where(
            Task.board_id == board_id, Task.status == payload.status
        )
    )
    next_pos = 0 if max_pos is None else max_pos + 1

    task = Task(
        board_id=board_id,
        title=payload.title,
        description=payload.description,
        status=payload.status,
        priority=payload.priority,
        due_date=payload.due_date,
        position=next_pos,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@router.patch("/api/tasks/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = _get_owned_task(db, task_id, current_user.id)
    updates = payload.model_dump(exclude_unset=True)

    old_status = task.status
    new_status = updates.get("status", old_status)

    for field, value in updates.items():
        if field != "status":
            setattr(task, field, value)

    if new_status != old_status:
        _reindex_column(db, task.board_id, old_status, exclude_id=task.id)
        dest_items = _reindex_column(db, task.board_id, new_status, exclude_id=task.id)
        task.status = new_status
        task.position = len(dest_items)

    db.commit()
    db.refresh(task)
    return task


@router.patch("/api/tasks/{task_id}/move", response_model=TaskOut)
def move_task(
    task_id: int,
    payload: TaskMove,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Di chuyển công việc trong cùng cột hoặc sang cột khác và chuẩn hóa thứ tự."""
    task = _get_owned_task(db, task_id, current_user.id)
    old_status = task.status
    new_status = payload.status

    if old_status == new_status:
        siblings = _reindex_column(db, task.board_id, old_status, exclude_id=task.id)
        target_index = max(0, min(payload.position, len(siblings)))
        siblings.insert(target_index, task)
        for idx, item in enumerate(siblings):
            item.position = idx
    else:
        _reindex_column(db, task.board_id, old_status, exclude_id=task.id)
        dest_items = _reindex_column(db, task.board_id, new_status, exclude_id=task.id)
        task.status = new_status
        target_index = max(0, min(payload.position, len(dest_items)))
        dest_items.insert(target_index, task)
        for idx, item in enumerate(dest_items):
            item.position = idx

    db.commit()
    db.refresh(task)
    return task


@router.delete("/api/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    task = _get_owned_task(db, task_id, current_user.id)
    board_id = task.board_id
    col_status = task.status
    db.delete(task)
    db.flush()
    _reindex_column(db, board_id, col_status)
    db.commit()
    return None
