import { PrismaClient, UserRole, CourseStatus, EnrollmentStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const SEED_COURSES = [
  {
    id: '01950000-0000-7000-8000-000000000101',
    title: 'Lập trình Web Fullstack Thực chiến với NestJS & React',
    category: 'Co-op IT',
    instructorName: 'ThS. Nguyễn Minh Khoa',
    shortDescription: 'Xây dựng ứng dụng web doanh nghiệp hoàn chỉnh từ REST API, PostgreSQL đến giao diện React hiện đại.',
    description:
      'Khóa học tập trung vào quy trình phát triển phần mềm thực tế tại doanh nghiệp: thiết kế cơ sở dữ liệu quan hệ, phân quyền JWT & RBAC, xử lý giao dịch đồng thời, kiểm thử tự động và triển khai React + TypeScript.',
    tuitionFee: 4500000,
    capacity: 25,
    baseEnrolledCount: 11,
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000102',
    title: 'Ứng dụng Tin học Văn phòng Chuẩn Quốc tế MOS Excel & Word',
    category: 'Tin học MOS',
    instructorName: 'Cô Trần Thị Lan Anh',
    shortDescription: 'Làm chủ kỹ năng xử lý bảng tính, hàm phân tích dữ liệu và soạn thảo văn bản chuẩn thi chứng chỉ MOS.',
    description:
      'Chương trình luyện thi và ứng dụng thực hành Microsoft Office Specialist (MOS) dành cho sinh viên và nhân sự văn phòng: PivotTable, XLOOKUP, chuẩn hóa báo cáo, tự động hóa biểu mẫu và luyện đề sát chuẩn Certiport.',
    tuitionFee: 1800000,
    capacity: 30,
    baseEnrolledCount: 17,
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000103',
    title: 'Thiết kế Website Doanh nghiệp & Tối ưu SEO Kỹ thuật',
    category: 'Web & SEO',
    instructorName: 'Anh Lê Hoàng Nam',
    shortDescription: 'Xây dựng website tốc độ cao, chuẩn Core Web Vitals và triển khai chiến lược SEO On-page bền vững.',
    description:
      'Học viên được hướng dẫn từ kiến trúc thông tin, tối ưu tốc độ tải trang, cấu trúc dữ liệu Schema.org, phân tích từ khóa đến theo dõi hiệu quả tìm kiếm bằng Google Search Console.',
    tuitionFee: 2900000,
    capacity: 20,
    baseEnrolledCount: 8,
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000104',
    title: 'Vận hành & Triển khai Hệ thống Mini-ERP cho Doanh nghiệp SME',
    category: 'Mini-ERP',
    instructorName: 'ThS. Phạm Quốc Bảo',
    shortDescription: 'Số hóa quy trình bán hàng, tồn kho, mua hàng và công nợ trên nền tảng Mini-ERP tích hợp.',
    description:
      'Khóa học mô phỏng bài toán quản trị nguồn lực doanh nghiệp vừa và nhỏ: thiết lập danh mục vật tư, luồng phê duyệt đơn hàng, đối soát tồn kho thời gian thực và báo cáo quản trị.',
    tuitionFee: 3600000,
    capacity: 18,
    baseEnrolledCount: 9,
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000105',
    title: 'Kiểm thử Phần mềm Tự động & Bảo đảm Chất lượng API (QA/QC)',
    category: 'Co-op IT',
    instructorName: 'Chị Võ Thị Thu Hà',
    shortDescription: 'Thiết kế test case, kiểm thử API với Postman và tự động hóa kiểm thử hồi quy cho hệ thống web.',
    description:
      'Trang bị tư duy kiểm thử hộp đen, hộp trắng, viết kịch bản kiểm thử biên và đồng thời trên Postman/Newman cùng quy trình báo cáo lỗi chuẩn mực trong nhóm Agile.',
    tuitionFee: 3200000,
    capacity: 20,
    baseEnrolledCount: 20, // Full Course (enrolledCount === capacity)
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000106',
    title: 'Phân tích Dữ liệu Kinh doanh với Excel Power Query & Dashboard',
    category: 'Tin học MOS',
    instructorName: 'ThS. Đặng Minh Tuấn',
    shortDescription: 'Làm sạch dữ liệu đa nguồn bằng Power Query và xây dựng báo cáo trực quan phục vụ ra quyết định.',
    description:
      'Khóa học chuyên sâu dành cho chuyên viên phân tích nghiệp vụ và tài chính: tự động hóa quy trình ETL trên Excel, mô hình hóa dữ liệu Power Pivot và thiết kế Dashboard tương tác.',
    tuitionFee: 2400000,
    capacity: 15,
    baseEnrolledCount: 14, // Last-seat Course (availableSeats === 1)
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000107',
    title: 'Xây dựng Landing Page Chuyển đổi Cao & Phân tích Hành vi Người dùng',
    category: 'Web & SEO',
    instructorName: 'Anh Trịnh Đức Huy',
    shortDescription: 'Thiết kế giao diện responsive chuẩn UX/UI và đo lường phễu chuyển đổi với GA4 & Tag Manager.',
    description:
      'Kết hợp nguyên lý thiết kế giao diện hiện đại với kỹ thuật đo lường sự kiện người dùng, tối ưu tỷ lệ chuyển đổi và A/B testing cho chiến dịch số.',
    tuitionFee: 2200000,
    capacity: 22,
    baseEnrolledCount: 6,
    status: CourseStatus.PUBLISHED,
  },
  {
    id: '01950000-0000-7000-8000-000000000108',
    title: 'Tích hợp Kế toán & Quản trị Kho Nâng cao trên Mini-ERP (Nội bộ)',
    category: 'Mini-ERP',
    instructorName: 'ThS. Phạm Quốc Bảo',
    shortDescription: 'Chương trình đào tạo chuyên sâu về hạch toán tự động và kiểm soát chuỗi cung ứng nội bộ.',
    description:
      'Khóa học đang trong giai đoạn cập nhật giáo trình phiên bản mới trước khi mở đăng ký công khai cho học viên toàn hệ thống.',
    tuitionFee: 3900000,
    capacity: 15,
    baseEnrolledCount: 0,
    status: CourseStatus.HIDDEN,
  },
];

const DEMO_ROSTER_STUDENTS = [
  { id: '01950000-0000-7000-8000-000000000011', fullName: 'Lê Minh Quân', email: 'hocvien01@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000012', fullName: 'Phạm Ngọc Mai', email: 'hocvien02@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000013', fullName: 'Hoàng Gia Huy', email: 'hocvien03@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000014', fullName: 'Vũ Thị Thanh Trúc', email: 'hocvien04@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000015', fullName: 'Đỗ Quốc Khánh', email: 'hocvien05@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000016', fullName: 'Bùi Thị Mỹ Linh', email: 'hocvien06@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000017', fullName: 'Đặng Thành Đạt', email: 'hocvien07@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000018', fullName: 'Ngô Phương Thảo', email: 'hocvien08@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000019', fullName: 'Dương Nhật Minh', email: 'hocvien09@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000020', fullName: 'Huỳnh Bảo Ngọc', email: 'hocvien10@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000021', fullName: 'Phan Anh Tuấn', email: 'hocvien11@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000022', fullName: 'Tô Khánh Linh', email: 'hocvien12@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000023', fullName: 'Lý Hoàng Phúc', email: 'hocvien13@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000024', fullName: 'Trương Quỳnh Anh', email: 'hocvien14@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000025', fullName: 'Mai Đức Trọng', email: 'hocvien15@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000026', fullName: 'Võ Minh Thư', email: 'hocvien16@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000027', fullName: 'Cao Tiến Dũng', email: 'hocvien17@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000028', fullName: 'Đinh Thị Hồng Nhung', email: 'hocvien18@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000029', fullName: 'Tạ Quang Vinh', email: 'hocvien19@pkstech.com.vn' },
  { id: '01950000-0000-7000-8000-000000000030', fullName: 'Lâm Thảo Vy', email: 'hocvien20@pkstech.com.vn' },
];

async function main() {
  const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
  const studentPasswordHash = await bcrypt.hash('Student@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@pkstech.com.vn' },
    update: {
      fullName: 'Quản trị viên PKS',
      role: UserRole.ADMIN,
    },
    create: {
      id: '01950000-0000-7000-8000-000000000001',
      fullName: 'Quản trị viên PKS',
      email: 'admin@pkstech.com.vn',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: 'student@pkstech.com.vn' },
    update: {
      fullName: 'Nguyễn Văn An',
      role: UserRole.STUDENT,
    },
    create: {
      id: '01950000-0000-7000-8000-000000000002',
      fullName: 'Nguyễn Văn An',
      email: 'student@pkstech.com.vn',
      passwordHash: studentPasswordHash,
      role: UserRole.STUDENT,
    },
  });

  await prisma.user.upsert({
    where: { email: 'student2@pkstech.com.vn' },
    update: {
      fullName: 'Trần Thị Bình',
      role: UserRole.STUDENT,
    },
    create: {
      id: '01950000-0000-7000-8000-000000000003',
      fullName: 'Trần Thị Bình',
      email: 'student2@pkstech.com.vn',
      passwordHash: studentPasswordHash,
      role: UserRole.STUDENT,
    },
  });

  const rosterStudents = [];
  for (const demoStudent of DEMO_ROSTER_STUDENTS) {
    const user = await prisma.user.upsert({
      where: { email: demoStudent.email },
      update: {
        fullName: demoStudent.fullName,
        role: UserRole.STUDENT,
      },
      create: {
        id: demoStudent.id,
        fullName: demoStudent.fullName,
        email: demoStudent.email,
        passwordHash: studentPasswordHash,
        role: UserRole.STUDENT,
      },
    });
    rosterStudents.push(user);
  }

  const preEnrolledCourseIds = [
    '01950000-0000-7000-8000-000000000101',
    '01950000-0000-7000-8000-000000000102',
  ];

  let totalSeedEnrollments = 0;

  for (const [courseIndex, course] of SEED_COURSES.entries()) {
    const isPreEnrolled = preEnrolledCourseIds.includes(course.id);
    const seedEnrolleeIds = [
      ...(isPreEnrolled ? [student1.id] : []),
      ...rosterStudents.slice(0, course.baseEnrolledCount).map((student) => student.id),
    ];

    await prisma.course.upsert({
      where: { id: course.id },
      update: {
        title: course.title,
        category: course.category,
        instructorName: course.instructorName,
        shortDescription: course.shortDescription,
        description: course.description,
        tuitionFee: course.tuitionFee,
        capacity: course.capacity,
        status: course.status,
      },
      create: {
        id: course.id,
        title: course.title,
        category: course.category,
        instructorName: course.instructorName,
        shortDescription: course.shortDescription,
        description: course.description,
        tuitionFee: course.tuitionFee,
        capacity: course.capacity,
        enrolledCount: 0,
        status: course.status,
      },
    });

    for (const [studentIndex, userId] of seedEnrolleeIds.entries()) {
      const enrolledAt = new Date(
        Date.UTC(2026, 11, 1 + (studentIndex % 12), 2 + (courseIndex % 8), (studentIndex * 7) % 60, 0),
      );
      await prisma.enrollment.upsert({
        where: {
          userId_courseId: {
            userId,
            courseId: course.id,
          },
        },
        update: {
          status: EnrollmentStatus.CONFIRMED,
        },
        create: {
          userId,
          courseId: course.id,
          status: EnrollmentStatus.CONFIRMED,
          enrolledAt,
        },
      });
      totalSeedEnrollments += 1;
    }

    const confirmedCount = await prisma.enrollment.count({
      where: {
        courseId: course.id,
        status: EnrollmentStatus.CONFIRMED,
      },
    });

    await prisma.course.update({
      where: { id: course.id },
      data: {
        capacity: Math.max(course.capacity, confirmedCount),
        enrolledCount: confirmedCount,
      },
    });
  }

  console.log(
    `Seed completed: ${3 + rosterStudents.length} users, ${SEED_COURSES.length} courses, ${totalSeedEnrollments} confirmed enrollments (2 pre-enrollments for student@pkstech.com.vn).`,
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
