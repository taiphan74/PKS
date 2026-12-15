import { useMemo, useState } from 'react';
import { BookOpen, GraduationCap, LayoutDashboard, LogOut, Menu, UserCheck } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useAuthStore } from '@/features/auth/auth.store';
import { cn } from '@/lib/utils';

export function Navbar() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = useMemo(() => {
    const items = [{ to: '/', end: true, icon: BookOpen, label: 'Khóa học' }];
    if (user?.role === 'STUDENT') {
      items.push({ to: '/my-courses', end: false, icon: UserCheck, label: 'Khóa học của tôi' });
    }
    if (user?.role === 'ADMIN') {
      items.push({ to: '/admin', end: false, icon: LayoutDashboard, label: 'Quản trị khóa học' });
    }
    return items;
  }, [user?.role]);

  const handleLogout = () => {
    setMobileOpen(false);
    navigate('/', { replace: true });
    queueMicrotask(() => clearSession());
    toast.success('Đã đăng xuất khỏi hệ thống.');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex items-center gap-2 min-h-11 rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150',
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
    );

  const renderNavLinks = (onNavigate?: () => void) =>
    navItems.map(({ to, end, icon: Icon, label }) => (
      <NavLink key={to} to={to} end={end} className={navLinkClass} onClick={onNavigate}>
        <Icon className="size-4" />
        {label}
      </NavLink>
    ));

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <span className="flex size-11 items-center justify-center rounded-control bg-brand-600 shadow-action text-white">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-base font-bold tracking-tight text-ink">PKS Portal</span>
              <span className="text-xs font-medium text-ink-subtle">
                Đào tạo &amp; Ghi danh
              </span>
            </span>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 lg:flex">
            {renderNavLinks()}
          </nav>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-border bg-canvas px-3 py-1.5">
                <span className="max-w-44 truncate text-sm font-medium text-ink">
                  {user.fullName}
                </span>
                <Badge variant={user.role === 'ADMIN' ? 'brand' : 'neutral'}>
                  {user.role === 'ADMIN' ? 'Quản trị viên' : 'Học viên'}
                </Badge>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="size-4" />
                Đăng xuất
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to="/login">Đăng nhập</Link>
              </Button>
              <Button asChild size="sm">
                <Link to="/register">Đăng ký</Link>
              </Button>
            </>
          )}
        </div>

        <div className="lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Mở menu điều hướng"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetHeader>
                <SheetTitle>PKS Course Portal</SheetTitle>
                <SheetDescription>Điều hướng cổng đào tạo và ghi danh</SheetDescription>
              </SheetHeader>

              <div className="mt-6 flex flex-col gap-2">
                {renderNavLinks(() => setMobileOpen(false))}
              </div>

              <div className="mt-auto border-t border-border pt-4">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-canvas p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{user.fullName}</p>
                        <p className="truncate text-xs text-ink-muted">{user.email}</p>
                      </div>
                      <Badge variant={user.role === 'ADMIN' ? 'brand' : 'neutral'}>
                        {user.role === 'ADMIN' ? 'Quản trị viên' : 'Học viên'}
                      </Badge>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={handleLogout}
                    >
                      <LogOut className="size-4" />
                      Đăng xuất
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" onClick={() => setMobileOpen(false)}>
                      <Link to="/login">Đăng nhập</Link>
                    </Button>
                    <Button asChild onClick={() => setMobileOpen(false)}>
                      <Link to="/register">Đăng ký</Link>
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
