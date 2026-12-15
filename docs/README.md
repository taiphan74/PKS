# Tài liệu & Kiểm thử (`/docs`)

Danh sách tài liệu bắt buộc theo yêu cầu đề bài:

- [x] **Sơ đồ ERD:** [erd.md](./erd.md) (Mermaid + đặc tả ràng buộc/index/concurrency) và bản đồ họa [erd.svg](./erd.svg) thể hiện 3 thực thể `users`, `courses`, `enrollments`.
- [x] **Postman Collection:** [postman_collection.json](./postman_collection.json) bao gồm đầy đủ luồng: Health, Đăng ký, Đăng nhập, Quản lý khóa học (CRUD), Ghi danh khóa học, Khóa học của tôi, Danh sách ghi danh (Admin) và các test script kiểm tra trạng thái/lỗi.
- [x] **Hình ảnh kiểm thử (`test-screenshots/`):** Chụp rõ Request & Response (đã ẩn JWT token) cho các trường hợp thành công (200/201) và các mã lỗi quan trọng (400/401/403/404/409).

## Hướng dẫn sử dụng Postman Collection

1. Khởi chạy PostgreSQL, seed dữ liệu mẫu và chạy backend tại `http://localhost:5000/api` (xem [README.md](../README.md)).
2. Mở Postman -> **Import** -> chọn tệp [postman_collection.json](./postman_collection.json).
3. Chạy theo thứ tự thư mục `01. Health` -> `02. Auth` -> `03. Public Courses` -> `04. Student Enrollments` -> `05. Admin Course Management & Roster` (hoặc dùng **Collection Runner**). Các request đăng nhập và tạo khóa học sẽ tự động lưu `studentToken`, `adminToken` và `createdCourseId` vào Collection Variables.

### Chạy lại trên cùng cơ sở dữ liệu

Chỉ dùng API cục bộ với dữ liệu demo đã seed. Mỗi lượt chạy tạo một tài khoản có email ngẫu nhiên và một khóa học riêng để kiểm tra ghi danh thành công và ghi danh trùng. Sau đó Admin ẩn khóa học này. Tài khoản và lượt ghi danh vẫn còn trong cơ sở dữ liệu.

Chạy toàn bộ collection hai lần liên tiếp từ thư mục gốc bằng Newman.

    npm exec --yes --package=newman@6 -- newman run docs/postman_collection.json -n 2

Kết quả trên PostgreSQL 16 qua hai lượt chạy là 64 requests, 126 assertions và 0 lỗi. Nếu xuất lại collection từ Postman, hãy xóa giá trị token trước khi đưa vào Git.

## Danh mục ảnh kiểm thử (`test-screenshots/`)

| STT | Tệp ảnh | Endpoint | Kết quả mong đợi | Mục đích kiểm thử |
|---:|---|---|---|---|
| 1 | [01-auth-register-201.png](./test-screenshots/01-auth-register-201.png) | `POST /api/auth/register` | `201 Created` | Đăng ký tài khoản Student mới |
| 2 | [02-auth-register-duplicate-409.png](./test-screenshots/02-auth-register-duplicate-409.png) | `POST /api/auth/register` | `409 EMAIL_ALREADY_EXISTS` | Chặn đăng ký trùng email |
| 3 | [03-auth-login-student-200.png](./test-screenshots/03-auth-login-student-200.png) | `POST /api/auth/login` | `200 OK` | Đăng nhập Student và cấp JWT |
| 4 | [04-auth-login-invalid-401.png](./test-screenshots/04-auth-login-invalid-401.png) | `POST /api/auth/login` | `401 INVALID_CREDENTIALS` | Từ chối sai mật khẩu |
| 5 | [05-courses-list-search-200.png](./test-screenshots/05-courses-list-search-200.png) | `GET /api/courses?search=NestJS&category=Co-op%20IT` | `200 OK` | Tìm kiếm theo tên và lọc theo danh mục |
| 6 | [06-course-detail-hidden-404.png](./test-screenshots/06-course-detail-hidden-404.png) | `GET /api/courses/:id` | `404 COURSE_NOT_FOUND` | Ẩn khóa học `HIDDEN` trên endpoint công khai |
| 7 | [07-enrollment-create-201.png](./test-screenshots/07-enrollment-create-201.png) | `POST /api/enrollments` | `201 Created` | Ghi danh khóa học còn chỗ |
| 8 | [08-enrollment-duplicate-409.png](./test-screenshots/08-enrollment-duplicate-409.png) | `POST /api/enrollments` | `409 ALREADY_ENROLLED` | Chặn ghi danh trùng lặp cùng khóa học |
| 9 | [09-enrollment-full-409.png](./test-screenshots/09-enrollment-full-409.png) | `POST /api/enrollments` | `409 COURSE_FULL` | Chặn ghi danh khi khóa học đã đủ sĩ số |
| 10 | [10-enrollments-my-200.png](./test-screenshots/10-enrollments-my-200.png) | `GET /api/enrollments/my` | `200 OK` | Xem danh sách khóa học của tôi (`YYYY-MM-DD`, `Asia/Ho_Chi_Minh`) |
| 11 | [11-admin-rbac-forbidden-403.png](./test-screenshots/11-admin-rbac-forbidden-403.png) | `GET /api/admin/courses` | `403 FORBIDDEN` | Chặn Student truy cập API quản trị |
| 12 | [12-admin-course-create-201.png](./test-screenshots/12-admin-course-create-201.png) | `POST /api/admin/courses` | `201 Created` | Admin tạo mới khóa học |
| 13 | [13-admin-course-update-200.png](./test-screenshots/13-admin-course-update-200.png) | `PATCH /api/admin/courses/:id` | `200 OK` | Admin cập nhật thông tin và trạng thái khóa học |
| 14 | [14-admin-capacity-below-enrolled-400.png](./test-screenshots/14-admin-capacity-below-enrolled-400.png) | `PATCH /api/admin/courses/:id` | `400 CAPACITY_BELOW_ENROLLED` | Chặn giảm `capacity < enrolledCount` |
| 15 | [15-admin-course-enrollments-200.png](./test-screenshots/15-admin-course-enrollments-200.png) | `GET /api/admin/courses/:id/enrollments` | `200 OK` | Admin xem danh sách học viên đã ghi danh theo khóa học |
| 16 | [16-admin-course-delete-conflict-409.png](./test-screenshots/16-admin-course-delete-conflict-409.png) | `DELETE /api/admin/courses/:id` | `409 COURSE_HAS_ENROLLMENTS` | Chặn xóa cứng khóa học đã có học viên ghi danh |
| 17 | [17-admin-course-delete-200.png](./test-screenshots/17-admin-course-delete-200.png) | `DELETE /api/admin/courses/:id` | `200 OK` | Admin xóa khóa học chưa có ghi danh |
| 18 | [18-validation-error-400.png](./test-screenshots/18-validation-error-400.png) | `POST /api/admin/courses` | `400 VALIDATION_ERROR` | Kiểm tra hợp lệ payload đầu vào |
