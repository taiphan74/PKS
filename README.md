# PKS Course & Enrollment Portal

**Trạng thái — In Development**

Ứng dụng tra cứu, quản lý và ghi danh khóa học công nghệ cho học viên và quản trị viên PKS.

## 1. Công nghệ dự kiến

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| Điều hướng | React Router v6+ với Protected Routes |
| Backend | NestJS, TypeScript, REST API |
| Cơ sở dữ liệu | PostgreSQL, Prisma ORM |
| Xác thực và phân quyền | JWT, bcrypt, RBAC |
| Kiểm thử | Jest, Supertest, Postman |

## 2. Chức năng dự kiến

**Student** — Đăng ký, đăng nhập, đăng xuất, tìm kiếm và lọc khóa học, xem chi tiết, ghi danh và xem các khóa học của mình.

**Admin/Staff** — Quản lý khóa học, điều chỉnh sĩ số tối đa và xem danh sách học viên theo khóa học.

## 3. Cấu trúc dự án

Dự án dùng npm Workspaces. Thư mục `frontend/` dành cho ứng dụng React, `backend/` dành cho API NestJS và [docs/](./docs/README.md) lưu tài liệu thiết kế và kiểm thử.

## 4. Cài đặt và cấu hình

Môi trường dự kiến gồm Node.js 24.x, npm 11.x, Docker (Docker Compose) hoặc PostgreSQL 15+.

1. Khởi chạy PostgreSQL cục bộ bằng Docker Compose (tạo sẵn 2 database `pks_portal` và `pks_portal_test` với múi giờ `Asia/Ho_Chi_Minh`):

       docker compose up -d

2. Sao chép các tệp `.env` mẫu tại thư mục gốc nếu chưa tồn tại:

       cp -n backend/.env.example backend/.env
       cp -n frontend/.env.example frontend/.env

3. Kiểm tra lại cấu hình trong `backend/.env` (`DATABASE_URL`, `DATABASE_URL_TEST`, `CORS_ORIGIN` mặc định `http://localhost:5173`) và thay `JWT_SECRET` bằng chuỗi ngẫu nhiên riêng. Trong `frontend/.env`, đặt `VITE_API_URL` trỏ đến API, mặc định là `http://localhost:5000/api`.

Hai workspace đang trong giai đoạn khởi tạo. Hướng dẫn cài đặt, migration, seed và chạy ứng dụng sẽ được bổ sung sau khi kiểm tra thực tế.

## 5. Thiết kế và kiểm thử

- **Thiết kế CSDL & ERD:** Xem đặc tả chi tiết (Mermaid, Data Dictionary, ràng buộc PostgreSQL, chống Race Condition và Index) tại [docs/erd.md](./docs/erd.md) hoặc bản đồ họa trực tiếp [docs/erd.svg](./docs/erd.svg).
- **Kiểm thử API:** Postman Collection và ảnh kết quả kiểm thử đang được theo dõi trong [danh sách cần hoàn thành](./docs/README.md).

![Sơ đồ ERD](./docs/erd.svg)

## 6. Tài khoản demo

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin/Staff | Chờ seed | Chờ seed |
| Student | Chờ seed | Chờ seed |
