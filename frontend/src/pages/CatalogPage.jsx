import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ProductCard } from '../components/ProductCard';
import { CartPanel } from '../components/CartPanel';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { SearchIcon } from '../components/Icons';
import { datadogRum } from '@datadog/browser-rum';

const PAGE_SIZE = 12;

export function CatalogPage() {
  const { isAuthenticated } = useAuth();
  const { items: cartItems, addItem, syncWithCatalog } = useCart();
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cartQtyMap = useMemo(() => {
    const map = new Map();
    for (const item of cartItems) {
      map.set(item.productId, item.qty);
    }
    return map;
  }, [cartItems]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');

    const operationName = 'load_products';
    const operationKey = `products-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;
    const operationOptions = {
      operationKey,
      context: {
        page,
        search_query: Boolean(searchQuery),
      },
    };

    datadogRum.startOperation(operationName, operationOptions);

    try {
      const params = new URLSearchParams({ page: String(page) });
      if (searchQuery) params.set('search', searchQuery);
      const data = await apiFetch(`/api/products?${params.toString()}`);
      setProducts(data.data || []);
      setTotal(Number(data.total) || 0);
      syncWithCatalog(data.data || []);
      datadogRum.succeedOperation(operationName, operationOptions);
    } catch (err) {
      datadogRum.failOperation(operationName, 'error', operationOptions);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, syncWithCatalog]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function handleSearchSubmit(event) {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  function handleResetSearch() {
    setSearchInput('');
    setSearchQuery('');
    setPage(1);
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6">
      <section aria-labelledby="catalog-heading" className="min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h1 id="catalog-heading" className="text-2xl font-medium text-ink-primary leading-tight">
              Katalog Produk
            </h1>
            <p className="text-sm text-ink-secondary mt-1 tabular-nums">
              {loading ? 'Memuat daftar produk...' : `${total} produk tersedia di katalog`}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="flex flex-col sm:flex-row gap-2 mb-5 p-3 bg-surface-50 rounded-xl border border-surface-150"
        >
          <div className="relative flex-1">
            <label htmlFor="catalog-search" className="sr-only">
              Cari nama produk
            </label>
            <SearchIcon className="w-[18px] h-[18px] text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="catalog-search"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama produk..."
              className="field-input pl-10"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-base btn-primary flex-1 sm:flex-none">
              Cari
            </button>
            {searchQuery && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="btn-base btn-secondary flex-1 sm:flex-none"
              >
                Reset
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <LoadingState message="Memuat katalog produk..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadProducts} />
        ) : products.length === 0 ? (
          <EmptyState
            title={searchQuery ? 'Produk tidak ditemukan' : 'Belum ada produk'}
            description={
              searchQuery
                ? `Tidak ada produk yang cocok dengan kata kunci "${searchQuery}".`
                : 'Admin belum menambahkan produk ke katalog ini.'
            }
            action={
              searchQuery ? (
                <button type="button" onClick={handleResetSearch} className="btn-base btn-secondary">
                  Tampilkan Semua Produk
                </button>
              ) : null
            }
          />
        ) : (
          <div className="p-3 sm:p-4 bg-surface-50 rounded-xl border border-surface-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  qty={cartQtyMap.get(product.id) || 0}
                  canPurchase={isAuthenticated}
                  onIncrement={(p) => addItem(p, 1)}
                  onDecrement={(p) => addItem(p, -1)}
                  onRequireLogin={() => navigate('/login', { state: { from: '/' } })}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Navigasi halaman katalog"
                className="mt-5 pt-4 border-t border-surface-150 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="btn-base btn-secondary"
                >
                  Sebelumnya
                </button>
                <span className="text-sm text-ink-secondary tabular-nums">
                  Halaman {page} dari {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="btn-base btn-secondary"
                >
                  Berikutnya
                </button>
              </nav>
            )}
          </div>
        )}
      </section>

      <div className="hidden xl:block">
        <CartPanel />
      </div>
    </div>
  );
}
