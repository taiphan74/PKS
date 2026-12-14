# Tài liệu & Kiểm thử (`/docs`)

Danh sách tài liệu bắt buộc theo yêu cầu đề bài:

- [ ] **Sơ đồ ERD:** `erd.png` (hoặc `erd.mmd` / `erd.drawio`) thể hiện tối thiểu 3 thực thể `Users`, `Courses`, `Enrollments`.
- [ ] **Postman Collection:** `postman_collection.json` bao gồm đầy đủ luồng: Đăng ký, Đăng nhập, Quản lý khóa học (CRUD), Ghi danh khóa học, Khóa học của tôi, Danh sách ghi danh (Admin).
- [ ] **Hình ảnh kiểm thử (`test-screenshots/`):** Chụp rõ Request & Response cho:
  - Các trường hợp thành công (200 / 201).
  - Các lỗi quan trọng (400 / 401 / 403 / 404 / 409): trùng email, ghi danh trùng lặp, hết chỗ (`enrolled_count >= capacity`), không đủ quyền Admin, giảm `capacity < enrolled_count`.
