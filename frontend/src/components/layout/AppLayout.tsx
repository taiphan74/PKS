import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface py-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-subtle sm:flex-row sm:px-6 lg:px-8">
          <p>© 2026 Công ty TNHH Công Nghệ &amp; Giáo Dục PKS — PKS Course &amp; Enrollment Portal</p>
          <p>PKS Education (Co-op IT &amp; MOS) · PKS Technology (Web &amp; Mini-ERP)</p>
        </div>
      </footer>
    </div>
  );
}
