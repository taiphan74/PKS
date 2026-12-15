import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CampusScene } from '@/components/ui/CampusScene';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LoadingSpinner } from '@/components/ui/state-views';
import { registerRequest } from '@/features/auth/auth.api';
import { registerSchema, type RegisterFormValues } from '@/features/auth/auth.schemas';
import { useAuthStore } from '@/features/auth/auth.store';
import { ApiClientError, applyValidationErrors, localizeApiError } from '@/lib/errors';
import { sanitizeReturnTo } from '@/lib/navigation';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useAuthStore((state) => state.user);
  const isHydrating = useAuthStore((state) => state.isHydrating);
  const setSession = useAuthStore((state) => state.setSession);

  const rawReturnTo = searchParams.get('returnTo');
  const loginHref = rawReturnTo
    ? `/login?returnTo=${encodeURIComponent(rawReturnTo)}`
    : '/login';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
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

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const payload = await registerRequest({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      setSession(payload.accessToken, payload.user);
      toast.success('Đăng ký tài khoản học viên thành công!');

      const defaultTarget = payload.user.role === 'ADMIN' ? '/admin' : '/';
      const destination = rawReturnTo
        ? sanitizeReturnTo(rawReturnTo, defaultTarget)
        : defaultTarget;
      navigate(destination, { replace: true });
    } catch (error) {
      const localized = localizeApiError(error);
      if (error instanceof ApiClientError && error.code === 'EMAIL_ALREADY_EXISTS') {
        setError('email', { type: 'server', message: localized });
      }
      applyValidationErrors(error, setError, ['fullName', 'email', 'password']);
      toast.error(localized);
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
            <UserPlus className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl tracking-tight text-ink">
              Đăng ký tài khoản học viên
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Tạo tài khoản để ghi danh và theo dõi khóa học tại PKS
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="register-fullName">Họ và tên</Label>
            <Input
              id="register-fullName"
              type="text"
              autoComplete="name"
              placeholder="Nguyễn Văn An"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'register-fullName-error' : undefined}
              disabled={isSubmitting}
              {...register('fullName')}
            />
            {errors.fullName ? (
              <p id="register-fullName-error" className="text-xs font-medium text-rose-600">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="hocvien@pkstech.com.vn"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'register-email-error' : undefined}
              disabled={isSubmitting}
              {...register('email')}
            />
            {errors.email ? (
              <p id="register-email-error" className="text-xs font-medium text-rose-600">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password">Mật khẩu (tối thiểu 8 ký tự)</Label>
            <Input
              id="register-password"
              type="password"
              autoComplete="new-password"
              placeholder="Nhập mật khẩu từ 8 ký tự"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'register-password-error' : undefined}
              disabled={isSubmitting}
              {...register('password')}
            />
            {errors.password ? (
              <p id="register-password-error" className="text-xs font-medium text-rose-600">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
          </Button>
        </form>

        <p className="mt-5 border-t border-border pt-4 text-center text-sm text-ink-muted">
          Đã có tài khoản?{' '}
          <Link to={loginHref} className="font-semibold text-brand-700 hover:underline">
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </section>
  );
}
