import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoadingSpinner } from '@/components/ui/state-views';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const CatalogPage = lazy(() => import('@/pages/CatalogPage'));
const CourseDetailPage = lazy(() => import('@/pages/CourseDetailPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const MyCoursesPage = lazy(() => import('@/pages/MyCoursesPage'));
const AdminCoursesPage = lazy(() => import('@/pages/AdminCoursesPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingSpinner label="Đang tải trang..." />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<CatalogPage />} />
            <Route path="/courses/:id" element={<CourseDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/my-courses"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <MyCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminCoursesPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
