import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFoundPage({
  title = 'Không tìm thấy trang yêu cầu',
  description = 'Đường dẫn không tồn tại hoặc khóa học hiện đã tạm ẩn khỏi danh mục công khai.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <section className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-border bg-surface px-6 py-14 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700 border border-brand-200">
        <Compass className="size-6" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">404</p>
      <h1 className="mt-1 text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{description}</p>
      <Button asChild className="mt-6">
        <Link to="/">Về trang chủ khóa học</Link>
      </Button>
    </section>
  );
}
