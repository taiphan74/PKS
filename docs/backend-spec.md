# Backend Specification — PKS Course & Enrollment Portal

## Problem Statement

Các **Student** cần một nơi đáng tin cậy để đăng ký tài khoản, tìm kiếm và lọc các **Published Course**, kiểm tra **Available Seats** chính xác và thực hiện **Enrollment** mà không gặp lỗi đăng ký trùng hoặc ghi danh vượt quá **Capacity** khi nhiều người cùng tranh suất cuối. Đồng thời, **Admin** cần công cụ tách biệt quyền hạn để tạo mới, chỉnh sửa, ẩn/xóa **Course**, điều chỉnh **Capacity** an toàn và theo dõi danh sách **Enrollment** theo từng khóa học, còn người đánh giá bài test cần một API chuẩn mực, nhất quán về phản hồi lỗi, phân trang và múi giờ Việt Nam.

## Solution

Xây dựng RESTful API bằng NestJS, TypeScript, Prisma và PostgreSQL dưới tiền tố chung `/api`, cung cấp khung JSON phản hồi đối xứng (`success`, `data`, `meta` / `error`), danh mục mã lỗi thống nhất, phân trang rõ ràng ngay từ đầu, phân quyền chặt chẽ dựa trên JWT + RBAC giữa **Student** và **Admin**, cùng giao dịch cơ sở dữ liệu khóa dòng bi quan (`SELECT ... FOR UPDATE`) cho mọi thao tác làm thay đổi sĩ số.

## User Stories

### Khách vãng lai (Chưa đăng nhập)

1. As a guest, I want to register a new **User** account with full name, email, and password, so that I become a **Student** and can enroll in courses.
2. As a guest, I want the system to normalize my email and reject duplicate registrations, so that each **User** has a single unambiguous identity.
3. As a guest, I want to log in with my email and password and receive an expiring access token, so that my identity stays authenticated across requests.
4. As a guest, I want to browse a paginated list of **Published Course**s with **Available Seats** and availability status, so that I can discover open programs.
5. As a guest, I want to search **Published Course**s by title and filter them by category, so that I can quickly find a relevant **Course**.
6. As a guest, I want to fetch the distinct list of categories from **Published Course**s, so that filter dropdowns stay accurate without hardcoding.
7. As a guest, I want to view the full details of a **Published Course**, so that I can review the instructor, tuition fee, and syllabus before deciding to enroll.
8. As a guest, I want requests to view a **Hidden Course** or access protected endpoints to be rejected appropriately, so that unpublished content and private actions remain protected.

### Student

9. As a **Student**, I want to fetch my own profile information, so that the client can restore my authenticated session and role.
10. As a **Student**, I want the **Published Course** detail endpoint to tell me whether I already have an **Enrollment** in that **Course**, so that the UI can display my current enrollment state accurately.
11. As a **Student**, I want to create an **Enrollment** in a **Published Course** that has **Available Seats**, so that my spot is reserved and **Enrolled Count** updates atomically.
12. As a **Student**, I want the system to block a duplicate **Enrollment** for the same **Course**, so that I cannot occupy multiple seats in one class.
13. As a **Student**, I want the system to reject my **Enrollment** attempt if the **Course** is a **Full Course** or a **Hidden Course**, so that capacity and publication rules are strictly enforced.
14. As a **Student**, I want concurrent **Enrollment** requests for the last seat of a **Course** to be serialized at the database level, so that exactly one **Student** succeeds and **Enrolled Count** never exceeds **Capacity**.
15. As a **Student**, I want to view a paginated list of my own **Enrollment**s with each **Course**'s details and **Enrollment Date** in Vietnam timezone (`YYYY-MM-DD`), so that I can track my registered programs accurately even around midnight.
16. As a **Student**, I want my existing **Enrollment**s to remain visible in my personal list even if an **Admin** later turns that **Course** into a **Hidden Course**, so that my enrollment history is never lost.
17. As a **Student**, I want my data isolated from other **Student**s and my access blocked on **Admin** endpoints, so that personal records and management operations remain secure.

### Admin

18. As an **Admin**, I want to log in using my administrator credentials and pass role-based access guards, so that only authorized staff can manage the portal.
19. As an **Admin**, I want to list all **Course**s—including **Hidden Course**s—with pagination and filters for search, category, and publication status, so that I can oversee the entire catalog.
20. As an **Admin**, I want to view the full details of any **Course** regardless of whether it is a **Published Course** or a **Hidden Course**, so that I can inspect and edit it before publishing.
21. As an **Admin**, I want to create a new **Course** with validated title, category, instructor, descriptions, tuition fee, **Capacity**, and status, so that new training offerings are cleanly structured.
22. As an **Admin**, I want to update an existing **Course**'s details, publication status, and **Capacity**, so that catalog information stays up to date.
23. As an **Admin**, I want the system to reject any **Capacity** reduction below the current **Enrolled Count** under a row lock, so that concurrent enrollments never violate capacity invariants.
24. As an **Admin**, I want to hard-delete a **Course** only when its **Enrolled Count** is zero, and receive a clear conflict error guiding me to switch it to a **Hidden Course** when **Enrollment**s exist, so that historical records stay intact.
25. As an **Admin**, I want to view a paginated list of all **Enrollment**s for a specific **Course** (including student full name, email, course title, **Enrollment Date**, and status), so that I can manage class rosters.
26. As an **Admin**, I want **Student**-only enrollment endpoints to reject my administrator token with a forbidden error, so that role boundaries stay strictly separated.

### System & Reviewer

27. As a system operator or reviewer, I want a health check endpoint verifying service readiness, so that local setup and integrations can be verified quickly.
28. As a system operator or reviewer, I want startup configuration validation to fail fast when required secrets are missing or left as placeholders, so that insecure deployments are prevented.
29. As a reviewer, I want an idempotent seed process providing demo **Admin** and **Student** accounts plus representative **Course**s (including full, last-seat, and hidden examples), so that every workflow can be tested immediately.

## Implementation Decisions

### Technology Stack & Platform

- **Runtime & Framework:** NestJS 11 with TypeScript on Express adapter, exposing all REST routes under global prefix `/api` with CORS configured for the frontend development origin.
- **Database & ORM:** PostgreSQL 16 accessed through Prisma 6 ORM (`UUIDv7` primary keys, `TIMESTAMPTZ(3)` UTC storage).
- **Configuration & Validation:** `@nestjs/config` validated at startup via `class-validator` and `class-transformer`; rejects missing or placeholder JWT secrets (`replace_with_a_random_secret`). Global `ValidationPipe` configured with `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
- **Authentication & Hashing:** `@nestjs/jwt` and Passport JWT strategy issuing tokens with explicit `JWT_EXPIRES_IN`; passwords hashed using `bcrypt` with salt rounds `>= 10`.

### Module Architecture

- **Configuration Module:** Validates environment variables at boot and provides typed configuration across modules.
- **Prisma Module:** Singleton database client lifecycle management (connect/disconnect hooks).
- **Common Layer:**
  - Global HTTP exception filter normalizing all framework, validation, database, and domain errors into the canonical error envelope.
  - Auth guards (`JwtAuthGuard`, `OptionalJwtAuthGuard`, `RolesGuard`) and parameter/metadata decorators (`@Roles()`, `@CurrentUser()`).
  - Pagination DTO & response helper computing pagination metadata.
  - Vietnam timezone date formatter converting UTC instants to `YYYY-MM-DD` in `Asia/Ho_Chi_Minh`.
- **Users Module:** Owns user persistence and lowercase email normalization.
- **Auth Module:** Handles registration (forcing `STUDENT` role), credential login, and authenticated profile lookup (`me`).
- **Courses Module:** Handles public catalog queries, distinct categories, public course detail with optional user context, and admin course CRUD with transactional capacity guards and delete-vs-hide enforcement.
- **Enrollments Module:** Handles transactional enrollment creation, student "My Courses" paginated queries, and admin per-course enrollment roster queries.
- **Health Module:** Exposes service health status.

### API Contract

| Method | Path | Access | Query / Body | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | — | Returns service status and timestamp |
| `POST` | `/api/auth/register` | Public | `fullName`, `email`, `password` | Always creates `STUDENT`; returns `201` with token & user (no password hash) |
| `POST` | `/api/auth/login` | Public | `email`, `password` | Returns `200` with token & user |
| `GET` | `/api/auth/me` | Authenticated | — | Returns current **User** profile from JWT |
| `GET` | `/api/courses` | Public | `search?`, `category?`, `page?`, `limit?` | Paginated **Published Course**s with derived seat fields |
| `GET` | `/api/courses/categories` | Public | — | Returns distinct `string[]` of categories from **Published Course**s |
| `GET` | `/api/courses/:id` | Public (Optional JWT) | — | Returns **Published Course** detail + `isEnrolled`; `404` if **Hidden Course** |
| `POST` | `/api/enrollments` | `STUDENT` only | `courseId` | Creates **Enrollment** inside row-locked transaction; returns `201` |
| `GET` | `/api/enrollments/my` | `STUDENT` only | `page?`, `limit?` | Paginated **Enrollment**s belonging only to authenticated **Student** |
| `GET` | `/api/admin/courses` | `ADMIN` only | `search?`, `category?`, `status?`, `page?`, `limit?` | Paginated list of all **Course**s |
| `GET` | `/api/admin/courses/categories` | `ADMIN` only | — | Returns distinct `string[]` of categories across all **Course**s (**Published Course** and **Hidden Course**) |
| `GET` | `/api/admin/courses/:id` | `ADMIN` only | — | Returns any **Course** detail (including **Hidden Course**) |
| `POST` | `/api/admin/courses` | `ADMIN` only | Course fields | Creates **Course** with `enrolledCount = 0`; returns `201` |
| `PATCH` | `/api/admin/courses/:id` | `ADMIN` only | Partial course fields | Row-locked transaction checks `newCapacity >= enrolledCount` |
| `DELETE` | `/api/admin/courses/:id` | `ADMIN` only | — | Hard-deletes if `enrolledCount === 0`; `409` otherwise |
| `GET` | `/api/admin/courses/:id/enrollments` | `ADMIN` only | `page?`, `limit?` | Paginated **Enrollment** roster for the specified **Course** |

### Response Envelope & Pagination Contract

- **Standard Success Response:** `{ "success": true, "data": <payload> }`.
- **Paginated List Response** (applied to `GET /api/courses`, `GET /api/admin/courses`, `GET /api/enrollments/my`, `GET /api/admin/courses/:id/enrollments`):
  - Query defaults & bounds: `page` defaults to `1` (minimum `1`), `limit` defaults to `10` (minimum `1`, maximum `50`).
  - Payload structure: `{ "success": true, "data": [...], "meta": { "page": number, "limit": number, "totalItems": number, "totalPages": number, "hasNextPage": boolean, "hasPrevPage": boolean } }`.
- **Derived Course Fields** (computed at response mapping time, never stored): `availableSeats` (`Math.max(0, capacity - enrolledCount)`), `isFull` (`enrolledCount >= capacity`), `availabilityStatus` (`'FULL' | 'AVAILABLE'`), and `isEnrolled` (boolean on public course detail).
- **Date Representation:** Client-facing enrollment dates are formatted as `YYYY-MM-DD` in `Asia/Ho_Chi_Minh`.

### Canonical Error Contract & Code Catalog

Every error response passes through the global exception filter with structure:

`{ "success": false, "error": { "code": "<ERROR_CODE>", "message": "<human-readable message>", "details": <array | object | null> } }`

- `details` is an array of `{ field, messages }` objects for `VALIDATION_ERROR`, a contextual object when helpful (such as `{ enrolledCount, requestedCapacity }`), or `null`.
- Stack traces and internal database messages are never exposed on `500` responses.

| HTTP Status | Error Code | Trigger Condition |
| :--- | :--- | :--- |
| `400` | `VALIDATION_ERROR` | DTO / query / UUID param validation failure or non-whitelisted fields |
| `400` | `CAPACITY_BELOW_ENROLLED` | Admin attempts to set **Capacity** lower than current **Enrolled Count** |
| `401` | `UNAUTHORIZED` | Missing, malformed, or expired JWT |
| `401` | `INVALID_CREDENTIALS` | Wrong email or password during login |
| `403` | `FORBIDDEN` | Authenticated **User** lacks required role (`STUDENT` on admin routes, `ADMIN` on student enrollment routes) |
| `404` | `COURSE_NOT_FOUND` | Course ID does not exist, or course is a **Hidden Course** on public detail endpoint |
| `404` | `USER_NOT_FOUND` | Authenticated user record no longer exists |
| `404` | `NOT_FOUND` | Unmatched route or generic missing resource |
| `409` | `EMAIL_ALREADY_EXISTS` | Registering with an email already present (case-insensitive) |
| `409` | `ALREADY_ENROLLED` | **Student** already has an **Enrollment** for that **Course** |
| `409` | `COURSE_FULL` | **Course** has reached **Capacity** (`enrolledCount >= capacity`) |
| `409` | `COURSE_NOT_AVAILABLE` | **Student** attempts to enroll in a **Hidden Course** |
| `409` | `COURSE_HAS_ENROLLMENTS` | **Admin** attempts to hard-delete a **Course** with `enrolledCount > 0` |
| `500` | `INTERNAL_SERVER_ERROR` | Unexpected unhandled server error |

### Validation, Security & Concurrency Rules

- **Registration & Account Hygiene:** `fullName` 2–120 characters; `email` normalized via `trim().toLowerCase()`; `password` minimum 8 characters; public registration always assigns `STUDENT` and rejects client-supplied `role`, `userId`, or `enrolledCount` via strict DTO whitelisting. Password hashes are never returned in any response, and tokens/passwords are never logged.
- **Database Integrity Constraints:** Case-insensitive unique index on user email; composite unique constraint on `(user_id, course_id)` in enrollments; `CHECK` constraints enforcing `capacity >= 1`, `enrolled_count >= 0`, `enrolled_count <= capacity`, `tuition_fee >= 0`; `ON DELETE RESTRICT` on both foreign keys of enrollments; targeted composite indexes for student "My Courses", admin course roster, and public catalog filtering.
- **Concurrency Safety:** Both **Enrollment** creation and **Admin** **Course** capacity updates execute inside a Prisma interactive transaction that locks the target course row with `SELECT ... FOR UPDATE`. Capacity, publication status, and duplicate enrollment checks are evaluated against the locked database row rather than stale pre-transaction reads, ensuring exact consistency between enrollment rows and `enrolled_count`.

### Seed Data Specification

Idempotent seed (`upsert`) creates:
- **Admin:** `admin@pkstech.com.vn` / `Admin@123` (`ADMIN`)
- **Student 1:** `student@pkstech.com.vn` / `Student@123` (`STUDENT`, pre-enrolled in 2 courses)
- **Student 2:** `student2@pkstech.com.vn` / `Student@123` (`STUDENT`)
- **8 Representative Courses** spanning 4 PKS categories (`Co-op IT`, `Tin học MOS`, `Web & SEO`, `Mini-ERP`), including normal open courses, 1 **Full Course** (`enrolled_count === capacity`), 1 course with **Available Seats** equal to `1` (for last-seat concurrency verification), and 1 **Hidden Course**.

## Testing Decisions

- **Testing Philosophy:** Verify observable external behavior (HTTP status codes, JSON response/error envelopes, pagination metadata, and PostgreSQL state consistency) rather than internal service or repository implementation details.
- **Primary Testing Seam (Highest Seam):** End-to-end HTTP boundary via NestJS testing application and Supertest connected directly to the dedicated PostgreSQL test database (`DATABASE_URL_TEST`). Every request exercises the real `ValidationPipe`, JWT/RBAC guards, `HttpExceptionFilter`, Prisma queries, and row-level transactions without mocking the database.
- **Secondary Narrow Seam:** Pure unit tests for the Vietnam timezone date-formatting utility, verifying UTC-to-`Asia/Ho_Chi_Minh` conversion across the `00:00–06:59` local morning boundary where UTC date differs from Vietnam calendar date.
- **Required Behavior Coverage:**
  - Authentication: register success, case-insensitive duplicate email (`409 EMAIL_ALREADY_EXISTS`), login success/failure (`401 INVALID_CREDENTIALS`), `/api/auth/me`, rejection of tampered/client-supplied `role`.
  - RBAC & Data Isolation: unauthenticated access (`401`), **Student** calling **Admin** endpoints (`403`), **Admin** calling **Student** enrollment endpoints (`403`), and Student A seeing only Student A's **Enrollment**s.
  - Public Catalog & Detail: search by title, filter by category, pagination `meta` accuracy, exclusion of **Hidden Course**s (`404` on detail), and accurate `isEnrolled` flag with optional JWT.
  - Admin Course Lifecycle: create, update, `400 CAPACITY_BELOW_ENROLLED` guard, hard delete with `0` enrollments vs `409 COURSE_HAS_ENROLLMENTS` when enrollments exist, toggle `HIDDEN`/`PUBLISHED`, and per-course enrollment roster pagination.
  - Enrollment Integrity & Concurrency: duplicate enrollment (`409 ALREADY_ENROLLED`), **Full Course** (`409 COURSE_FULL`), **Hidden Course** (`409 COURSE_NOT_AVAILABLE`), and **concurrent last-seat race test** firing simultaneous `POST /api/enrollments` requests from two **Student**s for the final seat—asserting exactly one `201 Created`, one `409 COURSE_FULL`, and exact agreement between database enrollment rows and `enrolled_count`.
- **Prior Art:** Backend workspace is greenfield; these E2E and unit tests establish the project's automated test baseline.

## Out of Scope

- **Student** self-service unenrollment / cancellation endpoint (`CANCELLED` status remains in the database enum solely for future schema compatibility).
- Payment gateway integration, invoicing, or tuition receipts.
- Refresh token rotation, password reset emails, or email verification flows.
- File/image uploads for course thumbnails or user avatars.
- Frontend UI implementation, Postman collection export, and screenshot capture (handled after Backend verification).

## Further Notes

- Derived from `ND_PV_FULLSTACK.pdf`, `docs/erd.md`, and `GLOSSARY.md`.
- Implementation will proceed in small, verifiable steps using scoped Conventional Commits (`feat(be):`, `test(be):`, `docs:`), followed by Postman collection export and request/response screenshot verification in `docs/`.
