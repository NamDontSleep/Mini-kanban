# TaskFlow — Bảng Quản Lý Công Việc Mini (Kanban)

Ứng dụng quản lý công việc theo phương pháp Kanban với giao diện **tối giản, chuyên nghiệp**, xây dựng bằng **FastAPI (Python)** và **React (Vite)**, thiết kế sẵn để triển khai tách biệt lên Cloud (**Vercel + Render/Railway + PostgreSQL**) và chạy tức thì ở local bằng **SQLite**.

---

## Tính năng chính

- **Xác thực người dùng (JWT + bcrypt):** Đăng ký, đăng nhập, phân tách hoàn toàn dữ liệu theo từng tài khoản. Tài khoản mới được tạo sẵn 1 bảng mẫu để trải nghiệm ngay.
- **Quản lý nhiều bảng (Multi-Board):** Tạo, chỉnh sửa tên/mô tả/màu nhận diện, xóa bảng và theo dõi tiến độ hoàn thành (`%`).
- **Bảng Kanban kéo-thả mượt mà:** Kéo thả thẻ công việc giữa 3 cột (**Cần làm**, **Đang làm**, **Hoàn thành**) hoặc sắp xếp lại thứ tự trong cùng cột (`@dnd-kit`), đồng bộ vị trí lưu xuống cơ sở dữ liệu, kèm nút chuyển trạng thái nhanh.
- **Tìm kiếm & Bộ lọc thông minh:** Tìm theo tiêu đề/mô tả, lọc theo mức độ ưu tiên (**Cao / Trung bình / Thấp**) và trạng thái hạn chót (**Quá hạn / Hôm nay / Có hạn chót**).
- **Sẵn sàng cho Cloud:** Tự động chuẩn hóa chuỗi kết nối PostgreSQL (`postgres://` → `postgresql+psycopg://`), cấu hình CORS linh hoạt qua `.env`, có endpoint `/api/health` và tài liệu Swagger `/docs`.

---

## Cấu trúc thư mục

```text
mini-kanban/
├── backend/
│   ├── app/
│   │   ├── main.py           # Khởi tạo FastAPI, CORS, Health Check
│   │   ├── config.py         # Đọc biến môi trường (.env)
│   │   ├── database.py       # SQLAlchemy Engine (SQLite local / PostgreSQL cloud)
│   │   ├── models.py         # ORM Models: User, Board, Task
│   │   ├── schemas.py        # Pydantic Validation Schemas
│   │   ├── security.py       # Hash mật khẩu (bcrypt) & JWT
│   │   ├── dependencies.py   # Dependency Injection (DB Session, Current User)
│   │   ├── seed.py           # Tạo bảng mẫu cho người dùng mới
│   │   └── routers/          # auth.py, boards.py, tasks.py
│   ├── tests/test_api.py     # Bộ test tự động toàn bộ luồng API
│   ├── requirements.txt
│   ├── Procfile              # Hỗ trợ deploy Railway / Heroku
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.js     # Fetch client kèm JWT & xử lý lỗi
│   │   ├── context/          # AuthContext
│   │   ├── components/       # AuthPage, Sidebar, Header, KanbanBoard, Modals...
│   │   ├── utils/            # Định dạng ngày, trạng thái quá hạn, độ ưu tiên
│   │   ├── App.jsx
│   │   └── index.css         # Hệ thống thiết kế tối giản
│   ├── vercel.json           # Cấu hình SPA Rewrite cho Vercel
│   ├── .env.example
│   └── package.json
└── render.yaml               # Blueprint deploy 1-click cho Render + PostgreSQL
```

---

## 1. Chạy dự án ở máy cá nhân (Local)

### Backend (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

- API chạy tại: `http://127.0.0.1:8000`
- Tài liệu Swagger UI: `http://127.0.0.1:8000/docs`
- Chạy kiểm thử tự động: `pytest`

### Frontend (React + Vite)

Mở terminal mới:

```powershell
cd frontend
npm install
npm run dev
```

- Giao diện web chạy tại: `http://localhost:5173` (Vite đã cấu hình proxy `/api` tự động trỏ về `http://127.0.0.1:8000`).

---

## 2. Hướng dẫn triển khai lên Cloud (Miễn phí / PaaS)

Đẩy toàn bộ mã nguồn thư mục `mini-kanban` lên một repository **GitHub**, sau đó thực hiện 2 bước:

### Bước A: Deploy Backend + PostgreSQL lên Render

**Cách nhanh (dùng file `render.yaml` có sẵn):**
1. Đăng nhập [Render](https://render.com) → chọn **New +** → **Blueprint**.
2. Kết nối repository GitHub của bạn → Render tự động tạo **PostgreSQL Database (`mini-kanban-db`)** và **Web Service (`mini-kanban-api`)**.
3. Sau khi deploy xong, sao chép URL Backend (ví dụ: `https://mini-kanban-api.onrender.com`) và kiểm tra `https://mini-kanban-api.onrender.com/api/health`.

*(Hoặc nếu dùng **Railway** / **Supabase + Render**: chỉ cần tạo Web Service trỏ Root Directory vào `backend`, Start Command là `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, rồi điền các biến môi trường `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`.)*

### Bước B: Deploy Frontend React lên Vercel

1. Đăng nhập [Vercel](https://vercel.com) → **Add New Project** → chọn repository GitHub.
2. Tại mục **Root Directory**, chọn `frontend`.
3. Tại mục **Environment Variables**, thêm:
   - `VITE_API_URL` = `https://mini-kanban-api.onrender.com` *(URL Backend ở Bước A, không có dấu `/` ở cuối)*
4. Bấm **Deploy**. Sau khi có tên miền Vercel (ví dụ `https://taskflow-demo.vercel.app`):
5. Quay lại **Render** → vào dịch vụ `mini-kanban-api` → **Environment** → cập nhật biến:
   - `CORS_ORIGINS` = `https://taskflow-demo.vercel.app,http://localhost:5173`
   - Lưu lại để Render khởi động lại dịch vụ với quyền CORS cho domain Vercel của bạn.

---

## Danh sách API chính

| Nhóm | Method | Endpoint | Mô tả |
| :--- | :--- | :--- | :--- |
| Hệ thống | `GET` | `/api/health` | Kiểm tra trạng thái server & database |
| Xác thực | `POST` | `/api/auth/register` | Đăng ký tài khoản mới + tạo bảng mẫu |
| Xác thực | `POST` | `/api/auth/login` | Đăng nhập lấy JWT access token |
| Xác thực | `GET` | `/api/auth/me` | Lấy thông tin người dùng hiện tại |
| Bảng | `GET` | `/api/boards` | Lấy danh sách bảng kèm thống kê tiến độ |
| Bảng | `POST` | `/api/boards` | Tạo bảng mới |
| Bảng | `GET` | `/api/boards/{id}` | Chi tiết bảng và danh sách công việc |
| Bảng | `PATCH` | `/api/boards/{id}` | Cập nhật tên, mô tả, màu sắc bảng |
| Bảng | `DELETE` | `/api/boards/{id}` | Xóa bảng và các công việc bên trong |
| Công việc | `POST` | `/api/boards/{id}/tasks` | Tạo công việc mới trong bảng |
| Công việc | `PATCH` | `/api/tasks/{id}` | Cập nhật thông tin công việc |
| Công việc | `PATCH` | `/api/tasks/{id}/move` | Di chuyển cột / sắp xếp lại vị trí kéo-thả |
| Công việc | `DELETE` | `/api/tasks/{id}` | Xóa công việc |
