from datetime import date, timedelta
from sqlalchemy.orm import Session

from app.models import Board, Task, User


def create_starter_board_for_user(db: Session, user: User) -> Board:
    """Tạo một bảng mẫu gọn gàng để người dùng mới có thể trải nghiệm ngay."""
    today = date.today()
    board = Board(
        name="Không gian làm việc",
        description="Bảng mẫu giúp bạn bắt đầu quản lý công việc theo phương pháp Kanban.",
        color="#0F172A",
        owner_id=user.id,
    )
    db.add(board)
    db.flush()

    starter_tasks = [
        Task(
            board_id=board.id,
            title="Lập danh sách mục tiêu tuần này",
            description="Xác định 3 đầu việc quan trọng nhất cần hoàn thành trong tuần và đặt mức ưu tiên rõ ràng.",
            status="todo",
            priority="high",
            position=0,
            due_date=today + timedelta(days=1),
        ),
        Task(
            board_id=board.id,
            title="Thiết kế cấu trúc dữ liệu & API",
            description="Kiểm tra các endpoint CRUD cho bảng công việc và tài liệu Swagger tại /docs.",
            status="todo",
            priority="medium",
            position=1,
            due_date=today + timedelta(days=3),
        ),
        Task(
            board_id=board.id,
            title="Hoàn thiện giao diện kéo-thả công việc",
            description="Thử kéo thẻ này sang cột Hoàn thành hoặc bấm vào thẻ để chỉnh sửa chi tiết.",
            status="in_progress",
            priority="high",
            position=0,
            due_date=today,
        ),
        Task(
            board_id=board.id,
            title="Khởi tạo tài khoản & không gian làm việc",
            description="Thiết lập hệ thống quản lý công việc cá nhân đã sẵn sàng sử dụng.",
            status="done",
            priority="low",
            position=0,
            due_date=today - timedelta(days=1),
        ),
    ]
    db.add_all(starter_tasks)
    db.commit()
    db.refresh(board)
    return board
