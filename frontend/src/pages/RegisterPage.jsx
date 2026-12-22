import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccessMessage('');

    if (name.trim().length < 2) {
      setError('Nama minimal 2 karakter.');
      return;
    }
    if (password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      setSuccessMessage('Akun berhasil dibuat. Mengalihkan ke halaman masuk...');
      setTimeout(() => navigate('/login'), 900);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="max-w-md mx-auto py-4 sm:py-8">
      <div className="p-6 sm:p-8 bg-surface-50 rounded-xl border border-surface-150">
        <h1 className="text-2xl font-medium text-ink-primary">Daftar Akun Baru</h1>
        <p className="text-sm text-ink-secondary mt-1">
          Akun baru otomatis memiliki peran pembeli (user).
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

          {successMessage && (
            <div
              role="status"
              className="p-3 rounded-md bg-[#EEFBE0] border border-[#9CBF1A] text-sm text-[#2F5A0B]"
            >
              {successMessage}
            </div>
          )}

          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-ink-primary mb-1">
              Nama lengkap
            </label>
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Anda"
              className="field-input"
              required
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-ink-primary mb-1">
              Email
            </label>
            <input
              id="reg-email"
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
            <label htmlFor="reg-password" className="block text-sm font-medium text-ink-primary mb-1">
              Password (minimal 8 karakter)
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              className="field-input"
              required
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-base btn-primary w-full mt-2">
            {submitting ? 'Mendaftarkan...' : 'Buat Akun'}
          </button>
        </form>

        <p className="mt-5 text-sm text-ink-secondary text-center">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-ink-primary font-medium underline underline-offset-2">
            Masuk di sini
          </Link>
        </p>
      </div>
    </section>
  );
}
