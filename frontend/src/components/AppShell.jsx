import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getInitials } from '../lib/format';
import {
  BoxIcon,
  CartIcon,
  CloseIcon,
  GridIcon,
  ListOrdersIcon,
  LogoutIcon,
  MenuIcon,
  ReceiptIcon,
} from './Icons';

const ROUTE_TITLES = {
  '/': 'Katalog',
  '/cart': 'Keranjang',
  '/orders': 'Riwayat Pesanan',
  '/admin/products': 'Kelola Produk',
  '/admin/orders': 'Semua Pesanan',
  '/login': 'Masuk',
  '/register': 'Daftar',
};

function SidebarLinks({ isAuthenticated, isAdmin, totalItems, onNavigate }) {
  const linkClass = ({ isActive }) =>
    `flex items-center justify-between gap-3 min-h-[44px] md:min-h-[38px] px-3 mb-1 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-limebrand-400 text-ink-primary'
        : 'text-ink-secondary hover:bg-surface-100 hover:text-ink-primary'
    }`;

  return (
    <div className="flex flex-col h-full">
      <div>
        <p className="px-3 mb-2 text-[15px] font-medium text-ink-primary">Belanja</p>
        <NavLink to="/" end className={linkClass} onClick={onNavigate}>
          <span className="flex items-center gap-3">
            <GridIcon />
            <span>Katalog</span>
          </span>
        </NavLink>
        {isAuthenticated && (
          <>
            <NavLink to="/cart" className={linkClass} onClick={onNavigate}>
              <span className="flex items-center gap-3">
                <CartIcon />
                <span>Keranjang</span>
              </span>
              {totalItems > 0 && (
                <span className="px-2 py-0.5 text-xs font-medium rounded-sm bg-ink-primary text-surface-0 tabular-nums">
                  {totalItems}
                </span>
              )}
            </NavLink>
            <NavLink to="/orders" className={linkClass} onClick={onNavigate}>
              <span className="flex items-center gap-3">
                <ReceiptIcon />
                <span>Riwayat Pesanan</span>
              </span>
            </NavLink>
          </>
        )}
      </div>

      {isAdmin && (
        <>
          <hr className="my-5 border-0 border-t-2 border-surface-150" />
          <div>
            <p className="px-3 mb-2 text-[15px] font-medium text-ink-primary">Admin</p>
            <NavLink to="/admin/products" className={linkClass} onClick={onNavigate}>
              <span className="flex items-center gap-3">
                <BoxIcon />
                <span>Kelola Produk</span>
              </span>
            </NavLink>
            <NavLink to="/admin/orders" className={linkClass} onClick={onNavigate}>
              <span className="flex items-center gap-3">
                <ListOrdersIcon />
                <span>Semua Pesanan</span>
              </span>
            </NavLink>
          </div>
        </>
      )}
    </div>
  );
}

export function AppShell({ children }) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);

  const pageLabel = ROUTE_TITLES[location.pathname] || 'Halaman';

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtnRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  function handleLogout() {
    logout();
    setDrawerOpen(false);
    navigate('/');
  }

  return (
    <div className="min-h-[100dvh] bg-surface-canvas md:p-5 lg:p-6">
      <div className="max-w-[1440px] mx-auto bg-surface-25 md:rounded-xl md:shadow-window min-h-[100dvh] md:min-h-[calc(100dvh-3rem)] flex flex-col">
        <header className="sticky top-0 z-30 bg-surface-25/95 border-b border-surface-150 md:border-b-0 px-4 py-3 md:px-6 md:py-4 flex items-center gap-3">
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-nav-drawer"
            className="lg:hidden btn-base btn-secondary px-3"
          >
            <MenuIcon />
            <span className="text-sm">Menu</span>
          </button>

          <Link
            to="/"
            className="text-xl font-medium tracking-tight text-ink-primary whitespace-nowrap"
          >
            Mini<span className="border-b-2 border-limebrand-400">Pos</span>
          </Link>

          <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 ml-3 text-[13px] text-ink-secondary">
            <span
              className="w-0 h-0 border-l-[4px] border-l-limebrand-600 border-y-[3px] border-y-transparent"
              aria-hidden="true"
            />
            <span className="text-ink-primary font-medium">{pageLabel}</span>
          </nav>

          <div className="flex-1" />

          {isAuthenticated ? (
            <div className="flex items-center gap-2 md:gap-3">
              <div className="hidden sm:flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-full bg-ink-primary text-surface-0 grid place-items-center text-xs font-medium shrink-0"
                  aria-hidden="true"
                >
                  {getInitials(user?.name)}
                </div>
                <div className="leading-tight">
                  <p className="text-sm font-medium text-ink-primary">{user?.name}</p>
                  <p className="text-xs text-ink-secondary">{user?.role === 'admin' ? 'Admin' : user?.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-base btn-secondary btn-compact px-3"
              >
                <LogoutIcon />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-base btn-secondary btn-compact">
                Masuk
              </Link>
              <Link to="/register" className="btn-base btn-primary btn-compact hidden sm:inline-flex">
                Daftar
              </Link>
            </div>
          )}
        </header>

        <div className="flex-1 flex flex-col lg:grid lg:grid-cols-[210px_minmax(0,1fr)] gap-5 lg:gap-6 px-3 pt-3 pb-24 sm:px-4 md:px-6 md:pb-6">
          <aside
            aria-label="Navigasi utama"
            className="hidden lg:flex flex-col justify-between p-4 bg-surface-0 rounded-xl border border-surface-150 self-start sticky top-6"
          >
            <SidebarLinks
              isAuthenticated={isAuthenticated}
              isAdmin={isAdmin}
              totalItems={totalItems}
            />
            {!isAuthenticated && (
              <div className="mt-6 pt-5 border-t border-surface-150 text-xs text-ink-secondary leading-relaxed">
                Masuk untuk menambahkan barang ke keranjang dan melihat riwayat pesanan.
              </div>
            )}
          </aside>

          <main className="min-w-0 flex-1 bg-surface-0 rounded-xl border border-surface-150 p-4 sm:p-5 md:p-6">
            {children}
          </main>
        </div>

        <footer className="hidden md:flex items-center justify-between px-6 pb-5 text-xs text-ink-secondary">
          <span>MiniPos, demo toko online dan pembayaran tiruan</span>
          <span>Harga dalam Rupiah (IDR)</span>
        </footer>
      </div>

      {drawerOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-ink-primary/40"
            onClick={() => {
              setDrawerOpen(false);
              menuBtnRef.current?.focus();
            }}
          />
          <div className="relative z-10 w-[280px] max-w-[85vw] bg-surface-0 h-full p-4 flex flex-col shadow-window">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-150">
              <span className="text-lg font-medium text-ink-primary">
                Mini<span className="border-b-2 border-limebrand-400">Pos</span>
              </span>
              <button
                ref={closeBtnRef}
                type="button"
                aria-label="Tutup menu"
                onClick={() => {
                  setDrawerOpen(false);
                  menuBtnRef.current?.focus();
                }}
                className="btn-base btn-secondary px-2.5"
              >
                <CloseIcon />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <SidebarLinks
                isAuthenticated={isAuthenticated}
                isAdmin={isAdmin}
                totalItems={totalItems}
                onNavigate={() => setDrawerOpen(false)}
              />
            </div>
            <div className="pt-4 border-t border-surface-150">
              {isAuthenticated ? (
                <button type="button" onClick={handleLogout} className="btn-base btn-secondary w-full">
                  <LogoutIcon />
                  <span>Keluar dari akun</span>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link to="/login" className="btn-base btn-secondary">
                    Masuk
                  </Link>
                  <Link to="/register" className="btn-base btn-primary">
                    Daftar
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Navigasi bawah"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-0 border-t border-surface-150 grid grid-cols-3 px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))]"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-md text-xs font-medium ${
              isActive ? 'bg-limebrand-400 text-ink-primary' : 'text-ink-secondary'
            }`
          }
        >
          <GridIcon className="w-5 h-5" />
          <span>Katalog</span>
        </NavLink>
        <NavLink
          to={isAuthenticated ? '/cart' : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-md text-xs font-medium ${
              isActive && isAuthenticated ? 'bg-limebrand-400 text-ink-primary' : 'text-ink-secondary'
            }`
          }
        >
          <CartIcon className="w-5 h-5" />
          <span>Keranjang{totalItems > 0 ? ` (${totalItems})` : ''}</span>
        </NavLink>
        <NavLink
          to={isAuthenticated ? '/orders' : '/register'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-md text-xs font-medium ${
              isActive && isAuthenticated ? 'bg-limebrand-400 text-ink-primary' : 'text-ink-secondary'
            }`
          }
        >
          <ReceiptIcon className="w-5 h-5" />
          <span>{isAuthenticated ? 'Pesanan' : 'Daftar'}</span>
        </NavLink>
      </nav>
    </div>
  );
}
