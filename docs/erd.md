# Thiết kế Cơ sở dữ liệu & Sơ đồ ERD — PKS Course & Enrollment Portal

Tài liệu đặc tả mô hình dữ liệu chuẩn hóa cho hệ thống **PKS Course & Enrollment Portal** sử dụng **PostgreSQL 16** và **Prisma ORM**.

> Xem bản đồ họa trực tiếp: [erd.svg](./erd.svg)

---

## 1. Tổng quan kiến trúc dữ liệu

Hệ thống xoay quanh **3 thực thể cốt lõi** (`users`, `courses`, `enrollments`), tách biệt rõ giữa dữ liệu lưu trữ bền vững và các trường tính toán (derived fields) tại tầng API:

- **Khóa chính (Primary Key):** Toàn bộ 3 bảng dùng **`UUID` (`@db.Uuid`, sinh bằng `UUIDv7`)** nhằm tránh lộ số lượng bản ghi/ID enumeration trên API (`/courses/1`, `/users/2`), tối ưu chèn tuần tự trên B-tree nhờ tiền tố thời gian và lưu trữ nhị phân 16 bytes trong PostgreSQL.
- **Thời gian & Múi giờ:** Mọi cột thời gian lưu dưới dạng **`TIMESTAMPTZ(3)`** (UTC instant). Khi trả dữ liệu cho client, backend chuyển đổi sang múi giờ **`Asia/Ho_Chi_Minh`** với định dạng `YYYY-MM-DD` (dùng `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })`) để tránh sai lệch ngày trong khung `00:00–06:59` giờ Việt Nam.

---

## 2. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    USERS {
        uuid id PK "UUIDv7 (@db.Uuid)"
        varchar full_name "VARCHAR(120) NOT NULL"
        varchar email UK "VARCHAR(255) UNIQUE LOWER"
        varchar password_hash "VARCHAR(255) bcrypt >= 10"
        enum role "UserRole: STUDENT | ADMIN"
        timestamptz created_at "TIMESTAMPTZ(3)"
        timestamptz updated_at "TIMESTAMPTZ(3)"
    }

    COURSES {
        uuid id PK "UUIDv7 (@db.Uuid)"
        varchar title "VARCHAR(200) NOT NULL"
        varchar category "VARCHAR(100) NOT NULL"
        varchar instructor_name "VARCHAR(120) NOT NULL"
        varchar short_description "VARCHAR(500) NOT NULL"
        text description "TEXT NOT NULL"
        int tuition_fee "INTEGER CHECK >= 0 (VND)"
        int capacity "INTEGER CHECK >= 1"
        int enrolled_count "INTEGER CHECK >= 0 AND <= capacity"
        enum status "CourseStatus: PUBLISHED | HIDDEN"
        timestamptz created_at "TIMESTAMPTZ(3)"
        timestamptz updated_at "TIMESTAMPTZ(3)"
    }

    ENROLLMENTS {
        uuid id PK "UUIDv7 (@db.Uuid)"
        uuid user_id FK "UUID RESTRICT, UK(user_id, course_id)"
        uuid course_id FK "UUID RESTRICT, UK(user_id, course_id)"
        enum status "EnrollmentStatus: CONFIRMED | CANCELLED"
        timestamptz enrolled_at "TIMESTAMPTZ(3) NOT NULL"
    }

    USERS ||--o{ ENROLLMENTS : "enrolls (1:N)"
    COURSES ||--o{ ENROLLMENTS : "has (1:N)"
```

### Quan hệ giữa các thực thể
- **`users` 1 — N `enrollments`:** Một học viên có thể ghi danh nhiều khóa học; mỗi bản ghi ghi danh thuộc đúng một tài khoản (`ON DELETE RESTRICT`).
- **`courses` 1 — N `enrollments`:** Một khóa học có nhiều lượt ghi danh, tối đa bằng `capacity` (`ON DELETE RESTRICT`).
- **`users` N — M `courses`** thông qua bảng trung gian `enrollments` kèm ràng buộc duy nhất tổng hợp `UNIQUE (user_id, course_id)`.

---

## 3. Đặc tả chi tiết các bảng (Data Dictionary)

### 3.1. Bảng `users`

| Cột | Kiểu PostgreSQL | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, UUIDv7 (`@db.Uuid`) | Định danh người dùng |
| `full_name` | `VARCHAR(120)` | `NOT NULL` | Họ tên đầy đủ (hiển thị trên hồ sơ & bảng Admin) |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE`, chuẩn hóa lowercase | Email đăng nhập; kiểm tra trùng ở tầng app + DB |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Mật khẩu băm bằng `bcrypt` (salt rounds `>= 10`); **không bao giờ trả về API** |
| `role` | `UserRole` | `NOT NULL`, default `'STUDENT'` | `STUDENT` \| `ADMIN` (đăng ký công khai luôn ép `STUDENT`) |
| `created_at` | `TIMESTAMPTZ(3)` | `NOT NULL`, default `now()` | Thời điểm tạo tài khoản |
| `updated_at` | `TIMESTAMPTZ(3)` | `NOT NULL`, `@updatedAt` | Thời điểm cập nhật gần nhất |

### 3.2. Bảng `courses`

| Cột | Kiểu PostgreSQL | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, UUIDv7 (`@db.Uuid`) | Định danh khóa học |
| `title` | `VARCHAR(200)` | `NOT NULL` | Tên khóa học (hỗ trợ tìm kiếm theo tên) |
| `category` | `VARCHAR(100)` | `NOT NULL` | Danh mục khóa học (hỗ trợ lọc & `GET /api/courses/categories`) |
| `instructor_name` | `VARCHAR(120)` | `NOT NULL` | Tên giảng viên phụ trách (thuộc tính hiển thị) |
| `short_description` | `VARCHAR(500)` | `NOT NULL` | Mô tả ngắn hiển thị trên Card danh sách khóa học |
| `description` | `TEXT` | `NOT NULL` | Mô tả chi tiết hiển thị ở trang chi tiết khóa học |
| `tuition_fee` | `INTEGER` | `NOT NULL`, `CHECK (tuition_fee >= 0)` | Học phí tính bằng VND (kiểu số nguyên tránh sai số dấu phẩy động) |
| `capacity` | `INTEGER` | `NOT NULL`, `CHECK (capacity >= 1)` | Sĩ số tối đa cho phép |
| `enrolled_count` | `INTEGER` | `NOT NULL`, default `0`, `CHECK (enrolled_count >= 0 AND enrolled_count <= capacity)` | Số lượng học viên đã ghi danh thực tế |
| `status` | `CourseStatus` | `NOT NULL`, default `'PUBLISHED'` | `PUBLISHED` (công khai) \| `HIDDEN` (ẩn khỏi catalog công khai) |
| `created_at` | `TIMESTAMPTZ(3)` | `NOT NULL`, default `now()` | Thời điểm tạo khóa học |
| `updated_at` | `TIMESTAMPTZ(3)` | `NOT NULL`, `@updatedAt` | Thời điểm cập nhật gần nhất |

### 3.3. Bảng `enrollments`

| Cột | Kiểu PostgreSQL | Ràng buộc | Mô tả |
| :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY`, UUIDv7 (`@db.Uuid`) | Định danh lượt ghi danh |
| `user_id` | `UUID` | `NOT NULL`, `FK -> users.id`, `ON DELETE RESTRICT` | Học viên thực hiện ghi danh (lấy từ JWT `sub`) |
| `course_id` | `UUID` | `NOT NULL`, `FK -> courses.id`, `ON DELETE RESTRICT` | Khóa học được ghi danh |
| `status` | `EnrollmentStatus` | `NOT NULL`, default `'CONFIRMED'` | `CONFIRMED` \| `CANCELLED` (dự phòng cho mở rộng hủy ghi danh) |
| `enrolled_at` | `TIMESTAMPTZ(3)` | `NOT NULL`, default `now()` | Thời điểm ghi danh |

**Ràng buộc duy nhất tổng hợp:** `UNIQUE (user_id, course_id)` — chặn tuyệt đối việc một học viên ghi danh trùng một khóa học ở tầng Database.

---

## 4. Trường tính toán tại tầng API (Derived Fields — Không lưu DB)

Các giá trị sau **không lưu cột cứng** trong cơ sở dữ liệu để tránh lệch trạng thái, mà được tính toán trực tiếp khi dựng JSON response:

- `availableSeats`: `Math.max(0, capacity - enrolledCount)`
- `isFull`: `enrolledCount >= capacity`
- `availabilityStatus`: `'FULL' | 'AVAILABLE'` (UI hiển thị *Hết chỗ* / *Còn chỗ*)
- `isEnrolled`: `boolean` trên `GET /api/courses/:id` (kiểm tra thông qua `OptionalJwtAuthGuard` khi người dùng đã đăng nhập)
- `enrolledDate`: Chuỗi `YYYY-MM-DD` chuyển đổi từ `enrollments.enrolled_at` theo múi giờ `Asia/Ho_Chi_Minh`

---

## 5. Ràng buộc toàn vẹn & Nghiệp vụ PostgreSQL

Do Prisma schema chưa hỗ trợ khai báo trực tiếp biểu thức `CHECK` và expression index, các ràng buộc sau được bổ sung bằng SQL thuần trong migration khởi tạo:

```sql
ALTER TABLE courses
  ADD CONSTRAINT courses_capacity_min CHECK (capacity >= 1),
  ADD CONSTRAINT courses_enrolled_count_non_negative CHECK (enrolled_count >= 0),
  ADD CONSTRAINT courses_enrolled_le_capacity CHECK (enrolled_count <= capacity),
  ADD CONSTRAINT courses_tuition_fee_non_negative CHECK (tuition_fee >= 0);

CREATE UNIQUE INDEX users_email_lower_uq ON users (LOWER(email));
```

### Quy tắc bảo toàn lịch sử & xóa khóa học
- Cả hai khóa ngoại `enrollments.user_id` và `enrollments.course_id` đều dùng **`ON DELETE RESTRICT`** (không dùng `CASCADE`) để bảo toàn lịch sử ghi danh và giữ đồng bộ `courses.enrolled_count`.
- **Chính sách xóa/ẩn của Admin:**
  - Nếu `enrolled_count === 0`: cho phép xóa cứng bản ghi khóa học (`DELETE`).
  - Nếu `enrolled_count > 0`: từ chối xóa cứng (`409 Conflict — COURSE_HAS_ENROLLMENTS`) và hướng dẫn Admin chuyển khóa học sang trạng thái **`HIDDEN`**.
  - Khóa học ở trạng thái `HIDDEN` không xuất hiện trên catalog công khai và không cho phép ghi danh mới, nhưng vẫn hiển thị đầy đủ trong mục **"Khóa học của tôi"** của học viên đã ghi danh trước đó và trong giao diện quản lý của Admin.

---

## 6. Chiến lược chống Race Condition (Concurrency Safety)

Mọi thao tác thay đổi sĩ số đều chạy trong **`prisma.$transaction`** kết hợp khóa dòng bi quan **`SELECT ... FOR UPDATE`** trên bảng `courses` theo một thứ tự khóa nhất quán (loại bỏ hoàn toàn nguy cơ deadlock):

1. **Luồng ghi danh (`POST /api/enrollments`):**
   - Khóa dòng khóa học: `SELECT id, capacity, enrolled_count, status FROM courses WHERE id = $1::uuid FOR UPDATE`.
   - Kiểm tra trạng thái mới nhất trong transaction: không tồn tại (`404`), `status !== 'PUBLISHED'` (`409`), `enrolled_count >= capacity` (`409`).
   - Tạo bản ghi `enrollments` (nếu vi phạm `UNIQUE(user_id, course_id)` -> Prisma `P2002` -> rollback và trả `409 ALREADY_ENROLLED`).
   - Tăng `enrolled_count = enrolled_count + 1`.
   - Khi 2 học viên đồng thời bấm ghi danh ở suất cuối: PostgreSQL tuần tự hóa 2 transaction trên cùng lock dòng → **đúng 1 lượt `201 Created` và 1 lượt `409 Conflict`**.
2. **Luồng Admin cập nhật sĩ số (`PATCH /api/admin/courses/:id`):**
   - Khóa **cùng dòng `courses`** bằng `SELECT ... FOR UPDATE` trong transaction.
   - Nếu `newCapacity < enrolled_count` → từ chối với `400 Bad Request` (`CAPACITY_BELOW_ENROLLED`), đảm bảo không xảy ra xung đột nếu học viên vừa ghi danh ở thời điểm Admin gửi request.

---

## 7. Chiến lược đánh chỉ mục (Indexing)

Ngoài các index mặc định từ `PRIMARY KEY` và `UNIQUE` (`users.email`, `enrollments(user_id, course_id)`), hệ thống chỉ bổ sung **3 composite index có chủ đích**:

1. **`enrollments (user_id, enrolled_at DESC)`** — phục vụ truy vấn *"Khóa học của tôi"* (`WHERE user_id = $1 ORDER BY enrolled_at DESC`) mà không cần sort trong bộ nhớ.
2. **`enrollments (course_id, enrolled_at DESC)`** — phục vụ *"Danh sách học viên ghi danh theo khóa"* của Admin (vì `UNIQUE(user_id, course_id)` có `user_id` đứng đầu nên không dùng cho truy vấn lọc theo `course_id`) và tăng tốc kiểm tra `ON DELETE RESTRICT`.
3. **`courses (status, category, created_at DESC)`** — phục vụ danh sách khóa học công khai, lọc theo danh mục và sắp xếp mới nhất. *(Tìm kiếm `title ILIKE '%keyword%'` ở quy mô cổng đào tạo hiện tại đạt độ trễ `< 1ms` sau khi thu hẹp theo `status`/`category`; chỉ cần bổ sung `pg_trgm` GIN index nếu danh mục mở rộng lên hàng chục nghìn khóa học.)*
