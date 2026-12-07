import os
import tempfile
from fastapi.testclient import TestClient

# Sử dụng SQLite tạm thời riêng cho bộ test để không ảnh hưởng DB local
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-12345"

from app.main import app  # noqa: E402


def test_full_kanban_workflow():
    with TestClient(app) as client:
        # 1. Health check
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "ok"

        # 2. Register user A
        reg = client.post(
            "/api/auth/register",
            json={
                "full_name": "Nguyễn Minh An",
                "email": "an@example.com",
                "password": "password123",
            },
        )
        assert reg.status_code == 201
        data = reg.json()
        token_a = data["access_token"]
        assert data["user"]["email"] == "an@example.com"
        headers_a = {"Authorization": f"Bearer {token_a}"}

        # Duplicate email rejected
        dup = client.post(
            "/api/auth/register",
            json={
                "full_name": "Trùng Email",
                "email": "AN@example.com",
                "password": "password123",
            },
        )
        assert dup.status_code == 409

        # 3. Login & /me
        login = client.post(
            "/api/auth/login",
            json={"email": "an@example.com", "password": "password123"},
        )
        assert login.status_code == 200

        me = client.get("/api/auth/me", headers=headers_a)
        assert me.status_code == 200
        assert me.json()["full_name"] == "Nguyễn Minh An"

        # 4. Starter board exists with 4 seeded tasks
        boards = client.get("/api/boards", headers=headers_a)
        assert boards.status_code == 200
        board_list = boards.json()
        assert len(board_list) == 1
        assert board_list[0]["total_tasks"] == 4
        assert board_list[0]["completed_tasks"] == 1

        # 5. Create new board
        created_board = client.post(
            "/api/boards",
            headers=headers_a,
            json={
                "name": "Phát hành v1.0",
                "description": "Theo dõi các đầu việc trước ngày ra mắt",
                "color": "#2563EB",
            },
        )
        assert created_board.status_code == 201
        board_id = created_board.json()["id"]

        # 6. Create 3 tasks in the new board
        t1 = client.post(
            f"/api/boards/{board_id}/tasks",
            headers=headers_a,
            json={
                "title": "Thiết kế trang đăng nhập",
                "description": "Tối giản và dễ sử dụng",
                "status": "todo",
                "priority": "high",
                "due_date": "2026-12-20",
            },
        ).json()
        t2 = client.post(
            f"/api/boards/{board_id}/tasks",
            headers=headers_a,
            json={
                "title": "Viết tài liệu hướng dẫn deploy",
                "status": "todo",
                "priority": "low",
            },
        ).json()
        t3 = client.post(
            f"/api/boards/{board_id}/tasks",
            headers=headers_a,
            json={
                "title": "Kiểm thử kéo thả Kanban",
                "status": "in_progress",
                "priority": "medium",
            },
        ).json()
        assert t1["position"] == 0
        assert t2["position"] == 1
        assert t3["position"] == 0

        # 7. Move task t2 above t1 in the same column
        moved_same = client.patch(
            f"/api/tasks/{t2['id']}/move",
            headers=headers_a,
            json={"status": "todo", "position": 0},
        )
        assert moved_same.status_code == 200
        assert moved_same.json()["position"] == 0

        # Move task t1 to in_progress at position 0
        moved_cross = client.patch(
            f"/api/tasks/{t1['id']}/move",
            headers=headers_a,
            json={"status": "in_progress", "position": 0},
        )
        assert moved_cross.status_code == 200
        assert moved_cross.json()["status"] == "in_progress"
        assert moved_cross.json()["position"] == 0

        # Verify column order
        detail = client.get(f"/api/boards/{board_id}", headers=headers_a).json()
        in_prog = [t for t in detail["tasks"] if t["status"] == "in_progress"]
        assert [t["id"] for t in in_prog] == [t1["id"], t3["id"]]

        # 8. Filter by search query and priority
        filtered = client.get(
            f"/api/boards/{board_id}/tasks?q=deploy&priority=low",
            headers=headers_a,
        ).json()
        assert len(filtered) == 1
        assert filtered[0]["id"] == t2["id"]

        # 9. Security isolation: User B cannot access User A's board or task
        reg_b = client.post(
            "/api/auth/register",
            json={
                "full_name": "Người dùng B",
                "email": "b@example.com",
                "password": "password123",
            },
        ).json()
        headers_b = {"Authorization": f"Bearer {reg_b['access_token']}"}
        assert client.get(f"/api/boards/{board_id}", headers=headers_b).status_code == 404
        assert client.delete(f"/api/tasks/{t1['id']}", headers=headers_b).status_code == 404

        # 10. Update & delete task and board
        updated = client.patch(
            f"/api/tasks/{t1['id']}",
            headers=headers_a,
            json={"title": "Thiết kế trang đăng nhập (đã duyệt)", "status": "done"},
        )
        assert updated.status_code == 200
        assert updated.json()["status"] == "done"

        assert client.delete(f"/api/tasks/{t3['id']}", headers=headers_a).status_code == 204
        assert client.delete(f"/api/boards/{board_id}", headers=headers_a).status_code == 204
