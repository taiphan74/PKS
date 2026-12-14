# PKS Course & Enrollment Portal

Cổng thông tin tra cứu, quản lý và ghi danh các khóa học công nghệ của PKS, kết nối học viên với các chương trình đào tạo thực chiến và đội ngũ vận hành.

## Language

### Vai trò

**User**:
Một người có danh tính định danh trong hệ thống bằng họ tên, email duy nhất và mật khẩu.
_Avoid_: Account, Member

**Student**:
Một **User** tham gia tra cứu **Published Course**, thực hiện **Enrollment** và theo dõi danh sách khóa học của mình.
_Avoid_: Learner, Customer, Trainee

**Admin**:
Một **User** có quyền quản trị danh mục **Course**, điều chỉnh **Capacity**, ẩn hoặc xóa khóa học và xem danh sách **Enrollment** theo từng khóa.
_Avoid_: Staff, Moderator, Operator

### Khóa học & Sĩ số

**Course**:
Một chương trình đào tạo công nghệ thuộc một danh mục cụ thể, có giảng viên phụ trách, mô tả, học phí và **Capacity**.
_Avoid_: Class, Program, Training

**Published Course**:
Một **Course** đang được công khai để **Student** tìm kiếm, xem chi tiết và thực hiện **Enrollment**.
_Avoid_: Active Course, Open Course, Public Course

**Hidden Course**:
Một **Course** đã bị **Admin** ẩn khỏi danh mục công khai và không tiếp nhận **Enrollment** mới, nhưng vẫn bảo toàn lịch sử với các **Student** đã ghi danh.
_Avoid_: Deleted Course, Archived Course, Draft Course

**Capacity**:
Sĩ số học viên tối đa cho phép của một **Course**, luôn lớn hơn hoặc bằng **Enrolled Count**.
_Avoid_: Max Students, Seat Limit, Quota

**Enrolled Count**:
Tổng số lượng **Enrollment** hợp lệ hiện có của một **Course**.
_Avoid_: Student Count, Current Seats

**Available Seats**:
Số chỗ còn trống của một **Course**, được tính bằng hiệu số không âm giữa **Capacity** và **Enrolled Count**.
_Avoid_: Remaining Slots, Open Spots

**Full Course**:
Một **Course** có **Enrolled Count** đạt hoặc vượt **Capacity**, khiến **Available Seats** bằng 0 và không thể nhận thêm **Enrollment**.
_Avoid_: Sold Out, Closed Course

### Ghi danh

**Enrollment**:
Sự kiện xác nhận duy nhất gắn một **Student** với một **Course**, làm tăng **Enrolled Count** của khóa học đó lên một đơn vị.
_Avoid_: Registration, Booking, Application

**Enrollment Date**:
Ngày thực hiện **Enrollment** được quy đổi sang múi giờ Việt Nam và biểu diễn theo định dạng chuẩn năm-tháng-ngày.
_Avoid_: Registration Timestamp
