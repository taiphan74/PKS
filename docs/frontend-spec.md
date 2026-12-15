# Frontend Specification — PKS Course & Enrollment Portal

## Problem Statement

Khách truy cập và các **Student** cần một giao diện web tiếng Việt rõ ràng, đáp ứng mượt mà trên cả máy tính và thiết bị di động để tra cứu các **Published Course**, kiểm tra chính xác **Available Seats**, đăng nhập hoặc tạo **User** mới thuận tiện, thực hiện **Enrollment** mà không bị gửi trùng yêu cầu hay nhìn thấy số chỗ cũ, đồng thời theo dõi danh sách **Enrollment** cá nhân. Song song đó, **Admin** cần một không gian quản trị tách biệt quyền hạn để thêm mới, chỉnh sửa, ẩn hoặc xóa **Course**, kiểm soát ràng buộc **Capacity** an toàn và xem danh sách **Enrollment** theo từng khóa mà không dùng các hộp thoại mặc định của trình duyệt (`alert`, `confirm`, `prompt`), còn người đánh giá bài test cần một ứng dụng tuân thủ đầy đủ tiêu chí UX, phân quyền và tách mã nguồn theo route.

## Solution

Xây dựng ứng dụng web một trang (SPA) bằng React 19, Vite, TypeScript, React Router v6+, Tailwind CSS v4 và `shadcn/ui`, giao tiếp hoàn toàn qua REST API `/api` của NestJS Backend. Giao diện sử dụng 100% tiếng Việt, phong cách Modern EdTech Light Mode dựa trên nguyên tắc thiết kế của skill `impeccable`, hỗ trợ tải lười theo route (`React.lazy` và `Suspense`), khôi phục phiên đăng nhập tập trung trước khi đánh giá bảo vệ route, quản lý trạng thái server bằng TanStack Query, kiểm tra dữ liệu biểu mẫu bằng React Hook Form kết hợp Zod, phản hồi bằng Toast Notification (`sonner`) và hộp thoại xác nhận tùy biến.

## User Stories

### Khách vãng lai (Chưa đăng nhập)

1. As a guest, I want to browse a paginated grid of **Published Course**s on the home page (6 items per page across 3 desktop, 2 tablet, and 1 mobile columns), so that I can scan available offerings comfortably on any screen size.
2. As a guest, I want each **Published Course** card to show title, category, instructor, short description, formatted tuition fee (`4.500.000 ₫` or `Miễn phí`), **Capacity**, **Enrolled Count**, **Available Seats**, and an icon-plus-text availability badge, so that I can evaluate options without relying on color alone.
3. As a guest, I want to search **Published Course**s by title with a 300ms debounce and filter by dynamic categories fetched from the backend, so that I avoid redundant network requests while finding relevant **Course**s quickly.
4. As a guest, I want my search keyword, selected category, and current page synchronized with URL query parameters and reset to page 1 whenever filters change, so that filtered views remain shareable and survive page reloads.
5. As a guest, I want to open a **Published Course** detail page showing full syllabus description, instructor, tuition fee, seat metrics, and availability status, so that I can review all information before deciding on an **Enrollment**.
6. As a guest, I want a clear not-found screen when opening a nonexistent URL or a **Hidden Course** detail URL, so that I understand the resource is unavailable and can return to the catalog easily.
7. As a guest, I want clicking the enroll button on a **Published Course** detail page to redirect me to `/login` while preserving a safe internal return path, so that I resume right back on that **Course** after signing in.
8. As a guest, I want to create a new **Student** **User** using full name, email, and password with instant client validation and server field-level error feedback, so that I know immediately if my input is invalid or my email already exists.
9. As a guest, I want to sign in with email and password or use one-click Demo quick-fill buttons (**Student** Demo and **Admin** Demo that populate inputs without auto-submitting), so that evaluators and testers can verify both roles effortlessly.

### Student

10. As a **Student**, I want my authenticated session persisted via token storage and verified against the profile endpoint before route guards evaluate on reload, so that refreshing a protected page does not falsely redirect me to `/login`.
11. As a **Student**, I want an expired or invalid token on any authenticated request to clear my session automatically and show a Vietnamese Toast notification, so that I am cleanly prompted to sign in again.
12. As a **Student**, I want a visible logout action in the navigation bar (and mobile menu) that clears my session and updates protected UI immediately, so that I can switch users safely.
13. As a **Student**, I want the **Published Course** detail view to reflect whether I already hold an **Enrollment** (`isEnrolled`) and disable the enroll button when pending, already enrolled, or on a **Full Course**, so that I cannot submit invalid requests.
14. As a **Student**, I want to receive clear Vietnamese Toast feedback when my **Enrollment** succeeds or fails with a conflict (`COURSE_FULL`, `ALREADY_ENROLLED`, `COURSE_NOT_AVAILABLE`) while automatically refreshing the **Course**'s seat availability from the server, so that what I see matches the database truth.
15. As a **Student**, I want a dedicated `/my-courses` page protected for authenticated **Student**s with pagination (10 items per page), so that I can review only my personal **Enrollment**s.
16. As a **Student**, I want `/my-courses` to display each **Course**'s title, category, instructor, tuition fee, **Enrollment Date** in `YYYY-MM-DD` format, and enrollment status—even if an **Admin** later turns it into a **Hidden Course**, so that my personal history stays accurate and visible.
17. As a **Student**, I want navigating directly to `/admin` to display a clear `403` access-denied view with a link back home without logging me out, so that role boundaries are respected gracefully.

### Admin

18. As an **Admin**, I want logging in directly (with no internal return path) to navigate me straight to `/admin`, so that I land immediately in my management workspace.
19. As an **Admin**, I want viewing a public **Course** detail page to render in read-only mode with a shortcut to manage that **Course** in `/admin` and no enroll button, so that I am never offered a **Student**-only action that returns `403`.
20. As an **Admin**, I want `/admin` to list all **Course**s—including **Hidden Course**s—with pagination (10 items per page) and filters for search, category, and publication status (`PUBLISHED` or `HIDDEN`), so that I can oversee the entire catalog.
21. As an **Admin**, I want to create and edit **Course**s in an accessible Modal Form with suggested categories (plus custom category input up to 100 characters), Zod validation, and backend `VALIDATION_ERROR` field binding, so that invalid submissions are caught cleanly without leaving `/admin`.
22. As an **Admin**, I want the edit Modal Form to prevent reducing **Capacity** below the current **Enrolled Count** both in client validation and by mapping `CAPACITY_BELOW_ENROLLED` server errors, so that seat invariants remain intact.
23. As an **Admin**, I want to toggle any **Course** between **Published Course** and **Hidden Course** directly from `/admin` with pending feedback and automatic list refresh, so that I can control catalog visibility quickly.
24. As an **Admin**, I want to delete a **Course** via a custom confirmation dialog (never native `window.confirm()`) when **Enrolled Count** is `0`, and be clearly guided to hide the **Course** instead whenever **Enrollment**s exist (`enrolledCount > 0` or `409 COURSE_HAS_ENROLLMENTS`), so that historical records are never lost accidentally.
25. As an **Admin**, I want to open a per-course **Enrollment** roster Drawer/Modal from `/admin` with independent pagination showing each **Student**'s full name, email, **Course** title, **Enrollment Date** (`YYYY-MM-DD`), and status, so that I can inspect rosters without losing my catalog filters or page position.

### System & Reviewer

26. As a reviewer, I want every async view and mutation to show explicit Loading (spinner or skeleton), Empty, Error (with retry), and Disabled submit button states, so that the portal feels responsive and never leaves users guessing.
27. As a reviewer, I want all success and error feedback delivered via accessible Toast notifications rather than native `window.alert()`, `confirm()`, or `prompt()`, so that the UI meets modern web standards.
28. As a reviewer, I want routes to be code-split via `React.lazy` and `Suspense` and responsive across Desktop and Mobile viewports (including a mobile navigation drawer and adaptive `/admin` card/table layouts), so that initial bundle size and mobile usability meet evaluation criteria.

## Implementation Decisions

### Technology Stack & Libraries

- **Core Runtime & Tooling:** React 19, Vite, TypeScript (strict mode), React Router v6+ with `React.lazy` and `Suspense` route-level code splitting.
- **Styling & Component System:** Tailwind CSS v4 (`@tailwindcss/vite`) combined with `shadcn/ui` built on Radix UI primitives (Dialog, AlertDialog, Sheet, Select, Tabs, Label, Slot), styling utilities (`clsx`, `tailwind-merge`, `class-variance-authority`), `lucide-react` icons, and `sonner` for Toast notifications.
- **Server State Management:** `@tanstack/react-query` paired with a centralized native `fetch` API client wrapper and `AbortController` support.
- **Client Auth State:** `zustand` holding lightweight session state (`token`, `user`, hydration status, and session actions) so both React views and the non-React API client layer can clear expired sessions atomically.
- **Forms & Validation:** `react-hook-form` with `zod` and `@hookform/resolvers` for declarative schema validation matching backend DTO constraints and direct field-error mapping from backend responses.

### Visual Design & Accessibility Direction

- **Design System Guidance:** Guided by the globally installed `impeccable` UI/UX skill under the *Operate* mode for clarity, scannability, and anti-clutter discipline (avoiding nested card-in-card clutter and keeping high text contrast).
- **Theme & Palette:** Modern EdTech Light Mode inspired by PKS Education's blue brand identity on crisp light neutral surfaces (`slate-50` canvas, white elevated surfaces with subtle hairline borders, semantic emerald/amber/rose/slate accents).
- **Typography:** Vietnamese-optimized sans-serif pairing (`Be Vietnam Pro` or `Plus Jakarta Sans` headings with `Inter` body text) with tabular numerals (`tabular-nums`) for seat counts, prices, and dates.
- **Accessibility:** Status badges always pair a `lucide-react` icon with clear Vietnamese text labels rather than relying on color alone; Radix primitives provide focus trapping, `Esc` dismissal, keyboard navigation, and accessible labels/error associations on every form field.
- **Responsiveness:** Mobile-first breakpoints supporting Desktop multi-column grids/tables and Mobile single-column layouts, mobile Sheet navigation drawer, and responsive Admin course cards/tables.

### Logical Module Architecture

- **API Client Layer:** Centralized HTTP wrapper reading `VITE_API_URL`, attaching `Authorization: Bearer <token>`, parsing the canonical `{ success, data, meta }` and `{ success: false, error: { code, message, details } }` JSON envelopes, handling non-JSON/network errors gracefully, and invoking the Auth store's session-clear action immediately when an authenticated request returns `401 UNAUTHORIZED`.
- **Auth Store & Session Hydrator:** Persists only the JWT access token in `localStorage`. On initial portal boot, when a token is present, marks hydration as pending and calls `GET /api/auth/me` to restore `user` and `role` before any route guard runs; clears invalid tokens cleanly without blocking public routes unnecessarily once resolved.
- **Router & Guard Layer:** Central route registry with lazy-loaded page chunks wrapped in `Suspense` with a shared loading fallback. Includes a reusable `ProtectedRoute` guard enforcing authentication and optional `allowedRoles`, a safe internal `returnTo` sanitizer (rejecting external URLs, protocol-relative paths, or unsafe schemes, defaulting to `/`), and dedicated `403` access-denied and `404` not-found views.
- **Error Localization Catalog:** Maps every backend error code (`VALIDATION_ERROR`, `CAPACITY_BELOW_ENROLLED`, `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `FORBIDDEN`, `COURSE_NOT_FOUND`, `USER_NOT_FOUND`, `NOT_FOUND`, `EMAIL_ALREADY_EXISTS`, `ALREADY_ENROLLED`, `COURSE_FULL`, `COURSE_NOT_AVAILABLE`, `COURSE_HAS_ENROLLMENTS`, `INTERNAL_SERVER_ERROR`) to clear Vietnamese user copy, with safe fallback to `error.message` and helper mapping `VALIDATION_ERROR.details` (`{ field, messages }[]`) directly into `react-hook-form` field errors.
- **Domain Feature Modules:**
  - *Auth Feature:* Login and Register forms, Zod schemas (`fullName` 2–120 chars, `email`, `password` >= 8 chars), Demo quick-fill buttons (`Student Demo` and `Admin Demo` filling fields without auto-submit), and post-auth redirect logic (`returnTo` if safe, else `/admin` for **Admin** or `/` for **Student**).
  - *Courses Feature:* Public catalog query hooks, category list hook, `300ms` debounced search + URL query parameter state (`search`, `category`, `page`), **Published Course** card grid, and **Published Course** detail view with role-aware action panel.
  - *Enrollments Feature:* Student enrollment mutation with `201` success and `409` conflict handling, automatic cache invalidation/refetch of course detail and catalog, and Student `/my-courses` paginated query view.
  - *Admin Feature:* Admin **Course** list query (with search, category, `PUBLISHED`/`HIDDEN` status filter, pagination), Create/Edit **Course** Modal Form (handling category suggestions + custom input, `tuitionFee`, `capacity >= enrolledCount`), publish/hide toggle action, custom delete confirmation dialog with `enrolledCount > 0` hide guidance, and paginated per-course **Enrollment** roster Drawer/Modal.
- **Shared UI & Layout Layer:** Sticky responsive Navbar (brand logo, navigation links conditioned on role, user badge + logout, mobile Sheet menu), global `Toaster` host, reusable `LoadingSpinner` / skeleton cards, `EmptyState`, `ErrorState` (with retry button), `PaginationControls`, and `ConfirmDialog`.

### Route Map & Role Access

| Route | Access Rule | Behavior & Notes |
| :--- | :--- | :--- |
| `/` | Public | Lazy-loaded **Published Course** catalog (`6`/page), URL-synced `search`, `category`, `page` |
| `/courses/:id` | Public (role-aware) | Lazy-loaded **Published Course** detail (`404` for **Hidden Course**); unauthenticated enroll redirects to `/login?returnTo=...`; **Admin** sees read-only view + shortcut to `/admin` |
| `/login` | Guest / Auth | Lazy-loaded login form + Demo quick-fill buttons; redirects away if already authenticated |
| `/register` | Guest / Auth | Lazy-loaded **Student** sign-up form; redirects away if already authenticated |
| `/my-courses` | `STUDENT` only | Lazy-loaded `ProtectedRoute`; unauthenticated -> `/login?returnTo=/my-courses`; **Admin** -> `403` access-denied screen |
| `/admin` | `ADMIN` only | Lazy-loaded `ProtectedRoute`; unauthenticated -> `/login?returnTo=/admin`; **Student** -> `403` access-denied screen without logout |
| `*` | Public | Lazy-loaded or lightweight `404` Not Found screen with navigation back to `/` |

### API Integration & Server State Rules

- **Endpoint Alignment:** Consumes all endpoints defined in the backend specification under `/api`: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/courses`, `GET /api/courses/categories`, `GET /api/courses/:id`, `POST /api/enrollments`, `GET /api/enrollments/my`, `GET /api/admin/courses`, `GET /api/admin/courses/categories`, `GET /api/admin/courses/:id`, `POST /api/admin/courses`, `PATCH /api/admin/courses/:id`, `DELETE /api/admin/courses/:id`, and `GET /api/admin/courses/:id/enrollments`.
- **Cache Invalidation & Source of Truth:**
  - After `POST /api/enrollments` succeeds (`201`) or returns a conflict (`409` such as `COURSE_FULL`, `ALREADY_ENROLLED`, `COURSE_NOT_AVAILABLE`), invalidate both the **Course** detail query and public catalog / `/my-courses` queries so **Available Seats**, **Enrolled Count**, and `isEnrolled` reflect the server response as the final authority.
  - After Admin create, update, publish/hide toggle, or delete mutations, invalidate Admin **Course** lists, **Published Course** lists, category options, and affected **Course** detail queries.
- **Auth Error Handling:**
  - On `401 UNAUTHORIZED` from an authenticated request (excluding invalid credential submission on `/login`), clear the stored token and Zustand user state immediately and show a Vietnamese Toast (`Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại`).
  - On `403 FORBIDDEN`, preserve the current authenticated session and surface clear Vietnamese access-denied feedback without signing the **User** out.

### Formatting, Pagination & Form Invariants

- **Language:** 100% Vietnamese interface labels, buttons, empty states, validation messages, and Toast notifications.
- **Currency & Seat Formatting:** Tuition fee `0` displays as `Miễn phí`; positive integers display with Vietnamese dot grouping and currency symbol (`4.500.000 ₫`). Seat summaries display **Enrolled Count**, **Capacity**, and **Available Seats** clearly alongside `Còn chỗ` / `Hết chỗ` status badges.
- **Date Formatting:** Display dates directly from the backend's `YYYY-MM-DD` strings (`Asia/Ho_Chi_Minh`) without re-parsing into local browser timezones that could shift calendar dates near midnight.
- **Pagination Defaults:** `6` items per page on `/` (matching 3-column desktop / 2-column tablet grids cleanly and showcasing pagination across the 7 seeded **Published Course**s) and `10` items per page on `/my-courses`, `/admin` course list, and `/admin` per-course **Enrollment** roster.
- **Search & Filter Behavior:** Catalog title search debounces by `300ms`; changing search text or category resets `page` to `1`; stale responses are automatically ignored by TanStack Query's query-key isolation.
- **Admin Category Input:** Combines quick selection of known categories (seeded and backend-returned) with free-text entry (1–100 chars) so **Admin**s can reuse existing categories or introduce new ones cleanly.
- **Demo Quick-Fill Hygiene:** The `Student Demo` and `Admin Demo` buttons on `/login` only populate the email and password fields with the seeded demo credentials (`student@pkstech.com.vn` / `Student@123` and `admin@pkstech.com.vn` / `Admin@123`) so the user remains in control of submitting.

## Testing Decisions

### Testing Philosophy

Verify observable external behavior from a user and reviewer perspective (rendered Vietnamese copy, accessible roles/labels, URL search parameters, route transitions, button disabled states, Toast messages, and refetch behavior) rather than testing internal hook state, component internals, or CSS utility classes.

### Primary Testing Seam (Highest Seam)

Full web-shell integration tests running React Router, TanStack Query, Zustand Auth store, React Hook Form + Zod, and the real page/UI components inside Vitest + React Testing Library + `@testing-library/user-event` + `@testing-library/jest-dom` (`jsdom`), stubbing only the network `fetch` boundary. This ensures every test exercises routing, auth hydration, API envelope parsing, error localization, form validation, and cache invalidation together.

### Required Behavior Coverage

- **Auth Restoration & Route Guards:** Startup `/api/auth/me` hydration keeps authenticated users on protected routes across reload; invalid/expired `401` clears token and shows Toast; unauthenticated `/my-courses` and `/admin` redirect to `/login` with safe `returnTo`; direct **Admin** login lands on `/admin`; **Student** visiting `/admin` renders `403` without logout; Demo quick-fill buttons populate fields without auto-submitting.
- **Public Catalog & Detail:** Renders **Published Course** cards with tuition formatting and availability badges; `300ms` debounced search and category filter update URL params and reset `page=1`; pagination navigates pages; Loading, Empty, and Error-with-retry states render properly; **Hidden Course** `404` renders not-found state; nonexistent routes render `404`.
- **Enrollment Flow:** Unauthenticated enroll redirects to `/login` and returns to the **Course** detail after login; **Admin** sees read-only detail without enroll button; submit button disables while mutation is pending, on **Full Course**, or when `isEnrolled` is `true`; `201` shows success Toast and refreshes state; `409` (`COURSE_FULL` / `ALREADY_ENROLLED`) shows Vietnamese error Toast and refetches availability from the server.
- **Student My Courses:** Lists only the authenticated **Student**'s **Enrollment**s with `YYYY-MM-DD` **Enrollment Date**, including **Enrollment**s whose **Course** is now a **Hidden Course**.
- **Admin Management:** Filters all **Course**s by search, category, and `PUBLISHED`/`HIDDEN` status; Modal Form validates `capacity >= enrolledCount` and binds server `VALIDATION_ERROR` field messages; toggling publish/hide updates list; deleting a **Course** uses custom `ConfirmDialog` (never `window.confirm()`) when `enrolledCount === 0` and blocks/guides to hiding when `enrolledCount > 0`; per-course **Enrollment** Drawer displays paginated student roster rows.

### Static Verification

- ESLint lint check, TypeScript typecheck (`tsc --noEmit`), and Vite production build (`npm --workspace=frontend run build`) must all pass without errors.

### Prior Art

The frontend workspace currently contains only configuration and guidance documentation (greenfield). This integration suite establishes the frontend automated testing baseline complementing the backend Supertest E2E and date-utility unit suites.

## Out of Scope

- Dark Mode toggle and bilingual Vietnamese/English language switcher.
- **Student** self-service unenrollment or cancellation controls.
- Payment gateway UI, tuition receipts, or file/image uploads for thumbnails and avatars.
- Committing third-party agent skill directories into the PKS Git repository (`impeccable` is installed globally outside the repo).
- Frontend code scaffolding, Postman collection export, and test screenshot capture (handled in subsequent execution steps).

## Further Notes

- Synthesized from `ND_PV_FULLSTACK.pdf`, `docs/backend-spec.md`, `GLOSSARY.md`, `frontend/AGENTS.md`, and the finalized `/grill-me` design decisions.
- Implementation will proceed incrementally using scoped Conventional Commits (`feat(fe):`, `test(fe):`, `docs:`) after this specification is reviewed.
