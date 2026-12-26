import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { datadogRum } from '@datadog/browser-rum';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from || '/';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const operationName = 'user_login';
    const operationKey = `login-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    const operationOptions = { operationKey };

    datadogRum.startOperation(operationName, operationOptions);

    try {
      await login(email.trim(), password);
      datadogRum.succeedOperation(operationName, operationOptions);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      datadogRum.failOperation(operationName, 'error', operationOptions);
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-md mx-auto py-4 sm:py-8">
      <div className="p-6 sm:p-8 bg-surface-50 rounded-xl border border-surface-150">
        <h1 className="text-2xl font-medium text-ink-primary">Masuk ke MiniPos</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Gunakan email dan password terdaftar untuk mengelola keranjang dan pesanan.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4" noValidate>
          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-[#FEF2F2] border border-[#DC2626] text-sm text-[#991B1B]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-ink-primary mb-1">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="field-input"
              required
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-medium text-ink-primary mb-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className="field-input"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-base btn-primary w-full mt-2">
            {submitting ? 'Memeriksa akun...' : 'Masuk'}
          </button>
        </form>

        <p className="mt-5 text-sm text-ink-secondary text-center">
          Belum punya akun?{' '}
          <Link to="/register" className="text-ink-primary font-medium underline underline-offset-2">
            Daftar akun baru
          </Link>
        </p>
      </div>
    </section>
  );
}
