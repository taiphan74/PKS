import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Outlet />
      </main>
      <footer className="bg-brand-50 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-center text-xs text-ink-subtle lg:flex-row lg:text-left sm:px-6 lg:px-8">
          <p>© 2026 Công ty TNHH Công Nghệ &amp; Giáo Dục PKS — PKS Course &amp; Enrollment Portal</p>
          <p>PKS Education (Co-op IT &amp; MOS) · PKS Technology (Web &amp; Mini-ERP)</p>
        </div>
      </footer>
    </div>
  );
}
