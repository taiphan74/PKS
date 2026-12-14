import { useState } from 'react';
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

  const handleLogout = () => {
    clearSession();
    setMobileOpen(false);
    toast.success('Đã đăng xuất khỏi hệ thống.');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150',
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
    );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <span className="flex size-9 items-center justify-center rounded-xl bg-brand-600 text-white">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight text-ink">PKS Portal</span>
              <span className="text-[11px] font-medium text-ink-subtle">
                Đào tạo &amp; Ghi danh
              </span>
            </span>
          </Link>

          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              <BookOpen className="size-4" />
              Khóa học
            </NavLink>
            {user?.role === 'STUDENT' ? (
              <NavLink to="/my-courses" className={navLinkClass}>
                <UserCheck className="size-4" />
                Khóa học của tôi
              </NavLink>
            ) : null}
            {user?.role === 'ADMIN' ? (
              <NavLink to="/admin" className={navLinkClass}>
                <LayoutDashboard className="size-4" />
                Quản trị khóa học
              </NavLink>
            ) : null}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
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

        <div className="md:hidden">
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
                <NavLink
                  to="/"
                  end
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <BookOpen className="size-4" />
                  Khóa học
                </NavLink>
                {user?.role === 'STUDENT' ? (
                  <NavLink
                    to="/my-courses"
                    className={navLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <UserCheck className="size-4" />
                    Khóa học của tôi
                  </NavLink>
                ) : null}
                {user?.role === 'ADMIN' ? (
                  <NavLink
                    to="/admin"
                    className={navLinkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <LayoutDashboard className="size-4" />
                    Quản trị khóa học
                  </NavLink>
                ) : null}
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
