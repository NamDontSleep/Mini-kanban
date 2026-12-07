import React, { useState } from "react";
import { AlertCircle, Eye, EyeOff, KanbanSquare } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login"); // 'login' | 'register'
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (mode === "register" && fullName.trim().length < 2) {
      setError("Vui lòng nhập họ tên ít nhất 2 ký tự.");
      return;
    }
    if (password.length < 6 && mode === "register") {
      setError("Mật khẩu cần tối thiểu 6 ký tự.");
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email: email.trim(), password });
      } else {
        await register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        });
      }
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand">
            <span className="brand-mark">
              <KanbanSquare size={16} strokeWidth={2.2} />
            </span>
            <span className="brand-name">TaskFlow</span>
          </div>
          <h1 className="auth-title">
            {mode === "login" ? "Chào mừng quay trở lại" : "Tạo không gian làm việc"}
          </h1>
          <p className="auth-subtitle">
            {mode === "login"
              ? "Đăng nhập để tiếp tục quản lý các bảng công việc của bạn."
              : "Tổ chức công việc gọn gàng và tập trung theo phương pháp Kanban."}
          </p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={`auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => switchMode("login")}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={`auth-tab ${mode === "register" ? "active" : ""}`}
            onClick={() => switchMode("register")}
          >
            Đăng ký
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && (
            <div className="alert-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          {mode === "register" && (
            <div className="form-group">
              <label className="form-label" htmlFor="auth-fullname">
                Họ và tên
              </label>
              <input
                id="auth-fullname"
                type="text"
                className="input"
                placeholder="Nguyễn Minh An"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="input"
              placeholder="ban@congty.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Mật khẩu
            </label>
            <div className="password-field">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                className="input"
                placeholder={mode === "register" ? "Tối thiểu 6 ký tự" : "Nhập mật khẩu"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={mode === "register" ? 6 : 1}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              <button
                type="button"
                className="btn-icon password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary auth-submit"
            disabled={submitting}
          >
            {submitting
              ? "Đang xử lý..."
              : mode === "login"
                ? "Đăng nhập"
                : "Tạo tài khoản"}
          </button>
        </form>

        <div className="auth-footnote">
          {mode === "register"
            ? "Tài khoản mới được tạo sẵn một bảng mẫu để bạn trải nghiệm ngay."
            : "Dữ liệu bảng công việc được lưu trữ riêng tư cho từng tài khoản."}
        </div>
      </div>
    </div>
  );
}
