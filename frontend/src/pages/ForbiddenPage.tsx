import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function ForbiddenPage() {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-border bg-surface px-6 py-14 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">Lỗi 403</p>
      <h1 className="mt-1 text-2xl font-bold text-ink">Không có quyền truy cập</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
        Tài khoản hiện tại của bạn không có quyền mở trang này. Phiên đăng nhập của bạn vẫn được giữ nguyên.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Quay về danh sách khóa học</Link>
      </Button>
    </section>
  );
}
