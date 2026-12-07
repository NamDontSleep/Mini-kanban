import React, { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { BOARD_COLORS } from "../utils/formatters.js";

export default function BoardModal({ isOpen, initialBoard, onClose, onSubmit }) {
  const isEditing = Boolean(initialBoard);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(BOARD_COLORS[0].hex);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (initialBoard) {
      setName(initialBoard.name || "");
      setDescription(initialBoard.description || "");
      setColor(initialBoard.color || BOARD_COLORS[0].hex);
    } else {
      setName("");
      setDescription("");
      setColor(BOARD_COLORS[0].hex);
    }
  }, [isOpen, initialBoard]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedName = name.trim();
    if (!cleanedName) {
      setError("Vui lòng nhập tên bảng.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onSubmit({
        name: cleanedName,
        description: description.trim() || null,
        color,
      });
      onClose();
    } catch (err) {
      setError(err.message || "Không thể lưu bảng công việc.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-card compact"
        role="dialog"
        aria-modal="true"
        aria-labelledby="board-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id="board-modal-title" className="modal-title">
            {isEditing ? "Chỉnh sửa bảng" : "Tạo bảng mới"}
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="alert-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="board-name">
                Tên bảng <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                id="board-name"
                type="text"
                className="input"
                placeholder="VD: Phát triển sản phẩm, Học tập..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                autoFocus
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="board-desc">
                Mô tả ngắn
              </label>
              <textarea
                id="board-desc"
                className="textarea"
                style={{ minHeight: 74 }}
                placeholder="Mục tiêu chính của bảng này là gì?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={300}
              />
            </div>

            <div className="form-group">
              <span className="form-label">Màu nhận diện</span>
              <div className="color-swatches">
                {BOARD_COLORS.map((item) => (
                  <button
                    key={item.hex}
                    type="button"
                    className={`color-swatch ${color === item.hex ? "selected" : ""}`}
                    style={{ backgroundColor: item.hex }}
                    onClick={() => setColor(item.hex)}
                    title={item.label}
                    aria-label={item.label}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Hủy
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Đang lưu..." : isEditing ? "Lưu thay đổi" : "Tạo bảng"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
