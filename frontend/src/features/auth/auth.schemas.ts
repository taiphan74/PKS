import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập địa chỉ email.')
    .email('Địa chỉ email không đúng định dạng.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Họ và tên phải có từ 2 đến 120 ký tự.')
    .max(120, 'Họ và tên tối đa 120 ký tự.'),
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập địa chỉ email.')
    .email('Địa chỉ email không đúng định dạng.')
    .max(255, 'Email tối đa 255 ký tự.'),
  password: z
    .string()
    .min(8, 'Mật khẩu phải có ít nhất 8 ký tự.')
    .max(128, 'Mật khẩu tối đa 128 ký tự.'),
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
