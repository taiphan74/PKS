import { z } from 'zod';

export function buildCourseFormSchema(minCapacity = 1) {
  return z.object({
    title: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tên khóa học.')
      .max(200, 'Tên khóa học tối đa 200 ký tự.'),
    category: z
      .string()
      .trim()
      .min(1, 'Vui lòng chọn hoặc nhập danh mục khóa học.')
      .max(100, 'Danh mục tối đa 100 ký tự.'),
    instructorName: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập tên giảng viên.')
      .max(120, 'Tên giảng viên tối đa 120 ký tự.'),
    shortDescription: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập mô tả ngắn.')
      .max(500, 'Mô tả ngắn tối đa 500 ký tự.'),
    description: z
      .string()
      .trim()
      .min(1, 'Vui lòng nhập nội dung mô tả chi tiết khóa học.'),
    tuitionFee: z
      .number({ invalid_type_error: 'Vui lòng nhập học phí là số nguyên không âm.' })
      .int('Học phí phải là số nguyên.')
      .max(2_147_483_647, 'Học phí tối đa là 2.147.483.647 VNĐ.')
      .min(0, 'Học phí không được nhỏ hơn 0.'),
    capacity: z
      .number({ invalid_type_error: 'Vui lòng nhập sĩ số tối đa là số nguyên dương.' })
      .int('Sĩ số tối đa phải là số nguyên.')
      .max(2_147_483_647, 'Sĩ số tối đa là 2.147.483.647 học viên.')
      .min(1, 'Sĩ số tối đa phải từ 1 học viên trở lên.')
      .refine((val) => val >= minCapacity, {
        message: `Sĩ số tối đa không được thấp hơn số học viên đã ghi danh (${minCapacity}).`,
      }),
    status: z.enum(['PUBLISHED', 'HIDDEN']),
  });
}

export type CourseFormValues = z.infer<ReturnType<typeof buildCourseFormSchema>>;
