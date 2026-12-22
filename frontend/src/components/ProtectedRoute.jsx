import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="rounded-xl bg-surface-50 border border-surface-150 p-6">
        <h1 className="text-xl font-medium text-ink-primary mb-2">Akses ditolak</h1>
        <p className="text-sm text-ink-secondary">
          Halaman ini hanya dapat dibuka oleh akun admin.
        </p>
      </div>
    );
  }

  return children;
}
