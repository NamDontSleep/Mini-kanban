from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from app.dependencies import get_current_user, get_db
from app.models import Board, Task, User
from app.schemas import BoardCreate, BoardDetailOut, BoardOut, BoardUpdate, TaskOut, TaskPriority, TaskStatus

router = APIRouter(prefix="/api/boards", tags=["Bảng công việc"])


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


def _board_counts_map(db: Session, board_ids: list[int]) -> dict[int, tuple[int, int]]:
    if not board_ids:
        return {}
    rows = db.execute(
        select(
            Task.board_id,
            func.count(Task.id).label("total"),
            func.coalesce(
                func.sum(case((Task.status == "done", 1), else_=0)), 0
            ).label("completed"),
        )
        .where(Task.board_id.in_(board_ids))
        .group_by(Task.board_id)
    ).all()
    return {row.board_id: (int(row.total), int(row.completed)) for row in rows}


def _serialize_board(board: Board, total: int = 0, completed: int = 0) -> BoardOut:
    return BoardOut(
        id=board.id,
        name=board.name,
        description=board.description,
        color=board.color,
        total_tasks=total,
        completed_tasks=completed,
        created_at=board.created_at,
        updated_at=board.updated_at,
    )


@router.get("", response_model=list[BoardOut])
def list_boards(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    boards = list(
        db.scalars(
            select(Board)
            .where(Board.owner_id == current_user.id)
            .order_by(Board.created_at.asc(), Board.id.asc())
        ).all()
    )
    counts = _board_counts_map(db, [b.id for b in boards])
    return [
        _serialize_board(board, *counts.get(board.id, (0, 0)))
        for board in boards
    ]


@router.post("", response_model=BoardOut, status_code=status.HTTP_201_CREATED)
def create_board(
    payload: BoardCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    board = Board(
        name=payload.name,
        description=payload.description,
        color=payload.color,
        owner_id=current_user.id,
    )
    db.add(board)
    db.commit()
    db.refresh(board)
    return _serialize_board(board, 0, 0)


@router.get("/{board_id}", response_model=BoardDetailOut)
def get_board_detail(
    board_id: int,
    q: str | None = Query(default=None, description="Tìm kiếm theo tiêu đề hoặc mô tả"),
    task_status: TaskStatus | None = Query(default=None, alias="status"),
    priority: TaskPriority | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    board = _get_owned_board(db, board_id, current_user.id)
    counts = _board_counts_map(db, [board.id])
    total, completed = counts.get(board.id, (0, 0))

    stmt = select(Task).where(Task.board_id == board.id)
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
    tasks = list(db.scalars(stmt).all())

    return BoardDetailOut(
        id=board.id,
        name=board.name,
        description=board.description,
        color=board.color,
        total_tasks=total,
        completed_tasks=completed,
        created_at=board.created_at,
        updated_at=board.updated_at,
        tasks=[TaskOut.model_validate(t) for t in tasks],
    )


@router.patch("/{board_id}", response_model=BoardOut)
def update_board(
    board_id: int,
    payload: BoardUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    board = _get_owned_board(db, board_id, current_user.id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(board, field, value)

    db.commit()
    db.refresh(board)
    counts = _board_counts_map(db, [board.id])
    return _serialize_board(board, *counts.get(board.id, (0, 0)))


@router.delete("/{board_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_board(
    board_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    board = _get_owned_board(db, board_id, current_user.id)
    db.delete(board)
    db.commit()
    return None
