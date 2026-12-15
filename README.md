# PKS Course & Enrollment Portal

Ứng dụng tra cứu, quản lý và ghi danh khóa học công nghệ cho học viên và quản trị viên PKS.

## 1. Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| Điều hướng | React Router v6+ với Protected Routes |
| Backend | NestJS, TypeScript, REST API |
| Cơ sở dữ liệu | PostgreSQL, Prisma ORM |
| Xác thực và phân quyền | JWT, bcrypt, RBAC |
| Kiểm thử | Vitest, Testing Library, Jest, Supertest |

## 2. Chức năng

**Student** — Đăng ký, đăng nhập, đăng xuất, tìm kiếm và lọc khóa học, xem chi tiết, ghi danh và xem các khóa học của mình.

**Admin/Staff** — Quản lý khóa học, điều chỉnh sĩ số tối đa và xem danh sách học viên theo khóa học.

## 3. Cấu trúc dự án

Dự án dùng npm Workspaces. Thư mục `frontend/` dành cho ứng dụng React, `backend/` dành cho API NestJS và [docs/](./docs/README.md) lưu tài liệu thiết kế và kiểm thử.

## 4. Cài đặt và cấu hình

Môi trường gồm Node.js 24.x, npm 11.x, Docker (Docker Compose) hoặc PostgreSQL 15+.

1. Khởi chạy PostgreSQL cục bộ bằng Docker Compose (tạo sẵn 2 database `pks_portal` và `pks_portal_test` với múi giờ `Asia/Ho_Chi_Minh`):

       docker compose up -d

2. Sao chép các tệp `.env` mẫu tại thư mục gốc nếu chưa tồn tại:

       cp -n backend/.env.example backend/.env
       cp -n frontend/.env.example frontend/.env

3. Kiểm tra lại cấu hình trong `backend/.env` (`DATABASE_URL`, `DATABASE_URL_TEST`, `CORS_ORIGIN` mặc định `http://localhost:5173`) và thay `JWT_SECRET` bằng chuỗi ngẫu nhiên riêng. Trong `frontend/.env`, đặt `VITE_API_URL` trỏ đến API, mặc định là `http://localhost:5000/api`.

4. Từ thư mục gốc, cài thư viện, tạo Prisma Client, áp dụng migration và nạp dữ liệu demo vào database phát triển.

       npm ci
       npm --workspace=backend run db:generate
       npm exec --workspace=backend -- prisma migrate deploy
       npm --workspace=backend run db:seed

5. Mở hai terminal tại thư mục gốc. Chạy `npm run dev:be` ở terminal thứ nhất và `npm run dev:fe` ở terminal thứ hai. Kiểm tra [API health](http://localhost:5000/api/health), sau đó mở [PKS Portal](http://localhost:5173).

## 5. Thiết kế và kiểm thử

Chạy các lệnh sau từ thư mục gốc để kiểm tra frontend, chạy unit test backend và build cả hai workspace.

    npm --workspace=frontend run lint
    npm --workspace=frontend run typecheck
    npm --workspace=frontend test
    npm --workspace=backend run typecheck
    npm --workspace=backend test -- --runInBand
    npm run build

**E2E xóa dữ liệu người dùng, khóa học và ghi danh trong database kiểm thử.** Chỉ dùng database riêng có thể tạo lại. Kiểm tra `DATABASE_URL_TEST` trong `backend/.env` trước khi chạy. Lệnh Bash sau áp dụng migration và chạy Supertest trên cùng database kiểm thử.

    (
      set -e
      export DATABASE_URL_TEST="$(node --env-file=backend/.env -p "process.env.DATABASE_URL_TEST || ''")"
      node -e 'if (new URL(process.env.DATABASE_URL_TEST).pathname !== "/pks_portal_test") process.exit(1)'
      export DATABASE_URL="$DATABASE_URL_TEST"
      npm exec --workspace=backend -- prisma migrate deploy
      npm --workspace=backend run test:e2e
    )

- **Thiết kế CSDL & ERD:** Xem đặc tả chi tiết (Mermaid, Data Dictionary, ràng buộc PostgreSQL, chống Race Condition và Index) tại [docs/erd.md](./docs/erd.md) hoặc bản đồ họa trực tiếp [docs/erd.svg](./docs/erd.svg).
- **Kiểm thử API:** Xem [Postman Collection](./docs/postman_collection.json), [danh mục ảnh kiểm thử](./docs/test-screenshots/) và hướng dẫn chạy tại [docs/README.md](./docs/README.md).

![Sơ đồ ERD](./docs/erd.svg)

## 6. Tài khoản demo

Sau khi seed trên database mới, mở [Đăng nhập](http://localhost:5173/login), chọn nút điền sẵn rồi bấm **Đăng nhập**, hoặc dùng trực tiếp thông tin dưới đây để kiểm thử trên Postman. Chỉ dùng các tài khoản này cho môi trường demo cục bộ.

| Vai trò | Email | Mật khẩu | Ghi chú |
|---|---|---|---|
| Admin/Staff | `admin@pkstech.com.vn` | `Admin@123` | Nút điền sẵn **Admin Demo** |
| Student 1 | `student@pkstech.com.vn` | `Student@123` | Nút điền sẵn **Student Demo** (có sẵn 2 lượt ghi danh) |
| Student 2 | `student2@pkstech.com.vn` | `Student@123` | Dùng để kiểm thử đăng ký song song / tách biệt dữ liệu |

Tài khoản Student có sẵn hai lượt ghi danh. Mở **Khóa học của tôi** để xem ngày ghi danh và trạng thái. Với Admin, mở **Quản trị khóa học** để chỉnh sửa sĩ số và xem danh sách học viên.
