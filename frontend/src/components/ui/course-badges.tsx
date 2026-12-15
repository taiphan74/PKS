import { CheckCircle2, Eye, EyeOff, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { CourseStatus, EnrollmentStatus } from '@/lib/types';

export function CourseAvailabilityBadge({
  isFull,
  availableVariant = 'success',
}: {
  isFull: boolean;
  availableVariant?: 'success' | 'neutral';
}) {
  if (isFull) {
    return (
      <Badge variant="danger">
        <XCircle className="size-3.5" aria-hidden="true" />
        Hết chỗ
      </Badge>
    );
  }
  return (
    <Badge variant={availableVariant}>
      <CheckCircle2 className="size-3.5" aria-hidden="true" />
      Còn chỗ
    </Badge>
  );
}

export function EnrollmentStatusBadge({ status }: { status: EnrollmentStatus }) {
  if (status === 'CONFIRMED') {
    return (
      <Badge variant="success">
        <CheckCircle2 className="size-3.5" aria-hidden="true" />
        Đã xác nhận
      </Badge>
    );
  }
  return (
    <Badge variant="danger">
      <XCircle className="size-3.5" aria-hidden="true" />
      Đã hủy
    </Badge>
  );
}

export function CoursePublishStatusBadge({ status }: { status: CourseStatus }) {
  if (status === 'PUBLISHED') {
    return (
      <Badge variant="success">
        <Eye className="size-3.5" aria-hidden="true" />
        Công khai
      </Badge>
    );
  }
  return (
    <Badge variant="warning">
      <EyeOff className="size-3.5" aria-hidden="true" />
      Đang ẩn
    </Badge>
  );
}
