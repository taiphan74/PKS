# Tài liệu & Kiểm thử (`/docs`)

Danh sách tài liệu bắt buộc theo yêu cầu đề bài:

- [x] **Sơ đồ ERD:** [erd.md](./erd.md) (Mermaid + đặc tả ràng buộc/index/concurrency) và bản đồ họa [erd.svg](./erd.svg) thể hiện 3 thực thể `users`, `courses`, `enrollments`.
- [ ] **Postman Collection:** `postman_collection.json` bao gồm đầy đủ luồng: Đăng ký, Đăng nhập, Quản lý khóa học (CRUD), Ghi danh khóa học, Khóa học của tôi, Danh sách ghi danh (Admin).
- [ ] **Hình ảnh kiểm thử (`test-screenshots/`):** Chụp rõ Request & Response cho:
  - Các trường hợp thành công (200 / 201).
  - Các lỗi quan trọng (400 / 401 / 403 / 404 / 409): trùng email, ghi danh trùng lặp, hết chỗ (`enrolled_count >= capacity`), không đủ quyền Admin, giảm `capacity < enrolled_count`.
