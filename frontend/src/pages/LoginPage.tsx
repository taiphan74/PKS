import { zodResolver } from '@hookform/resolvers/zod';
import { GraduationCap, KeyRound, ShieldCheck, UserCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CampusScene } from '@/components/ui/CampusScene';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/ui/state-views';
import { loginRequest } from '@/features/auth/auth.api';
import { loginSchema, type LoginFormValues } from '@/features/auth/auth.schemas';
import { useAuthStore } from '@/features/auth/auth.store';
import { applyValidationErrors, localizeApiError } from '@/lib/errors';
import { sanitizeReturnTo } from '@/lib/navigation';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const isHydrating = useAuthStore((state) => state.isHydrating);
  const setSession = useAuthStore((state) => state.setSession);

  const rawReturnTo = searchParams.get('returnTo');
  const registerHref = rawReturnTo
    ? `/register?returnTo=${encodeURIComponent(rawReturnTo)}`
    : '/register';

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isHydrating) {
    return <LoadingSpinner label="Đang kiểm tra phiên đăng nhập..." />;
  }

  if (user) {
    const defaultTarget = user.role === 'ADMIN' ? '/admin' : '/';
    const destination = rawReturnTo ? sanitizeReturnTo(rawReturnTo, defaultTarget) : defaultTarget;
    return <Navigate to={destination} replace />;
  }

  const fillDemoAccount = (email: string, password: string) => {
    setValue('email', email, { shouldValidate: true, shouldDirty: true });
    setValue('password', password, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const payload = await loginRequest({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      setSession(payload.accessToken, payload.user);
      toast.success(`Chào mừng ${payload.user.fullName} quay trở lại!`);

      const defaultTarget = payload.user.role === 'ADMIN' ? '/admin' : '/';
      const destination = rawReturnTo
        ? sanitizeReturnTo(rawReturnTo, defaultTarget)
        : defaultTarget;
      navigate(destination, { replace: true });
    } catch (error) {
      applyValidationErrors(error, setError, ['email', 'password']);
      toast.error(localizeApiError(error));
    }
  };

  return (
    <section className="mx-auto grid max-w-lg overflow-hidden rounded-panel bg-surface shadow-panel lg:my-8 lg:max-w-5xl lg:grid-cols-2">
      <div className="hidden items-center bg-brand-100 px-5 lg:flex">
        <CampusScene />
      </div>
      <div className="min-w-0 p-5 sm:p-9 lg:p-10">
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-brand-100 text-brand-700">
            <GraduationCap className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl tracking-tight text-ink">Đăng nhập hệ thống</h1>
            <p className="mt-1 text-sm text-ink-muted">
              Truy cập cổng ghi danh và quản lý khóa học PKS
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-brand-50 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-900">
            <KeyRound className="size-3.5" aria-hidden="true" />
            Điền nhanh tài khoản dùng thử (không tự gửi biểu mẫu)
          </p>
          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-surface text-xs"
              disabled={isSubmitting}
              onClick={() => fillDemoAccount('student@pkstech.com.vn', 'Student@123')}
            >
              <UserCheck className="size-3.5 text-brand-600" />
              Student Demo
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="bg-surface text-xs"
              disabled={isSubmitting}
              onClick={() => fillDemoAccount('admin@pkstech.com.vn', 'Admin@123')}
            >
              <ShieldCheck className="size-3.5 text-brand-600" />
              Admin Demo
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="student@pkstech.com.vn"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              disabled={isSubmitting}
              {...register('email')}
            />
            {errors.email ? (
              <p id="login-email-error" className="text-xs font-medium text-rose-600">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Mật khẩu</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              disabled={isSubmitting}
              {...register('password')}
            />
            {errors.password ? (
              <p id="login-password-error" className="text-xs font-medium text-rose-600">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>
        </form>

        <p className="mt-5 border-t border-border pt-4 text-center text-sm text-ink-muted">
          Chưa có tài khoản học viên?{' '}
          <Link to={registerHref} className="font-semibold text-brand-700 hover:underline">
            Đăng ký tài khoản mới
          </Link>
        </p>
      </div>
    </section>
  );
}
