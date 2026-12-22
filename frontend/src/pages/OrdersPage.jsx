import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { formatDateTime, formatRupiah } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

export function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch('/api/orders');
      setOrders(data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  return (
    <section aria-labelledby="orders-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 id="orders-heading" className="text-2xl font-medium text-ink-primary leading-tight">
            Riwayat Pesanan
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            Daftar pesanan terbaru tampil di bagian atas.
          </p>
        </div>
        <button type="button" onClick={loadOrders} className="btn-base btn-secondary btn-compact">
          Muat Ulang
        </button>
      </div>

      {loading ? (
        <LoadingState message="Memuat riwayat pesanan..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="Belum ada pesanan"
          description="Pesanan yang Anda checkout akan muncul di sini beserta status pembayarannya."
          action={
            <Link to="/" className="btn-base btn-primary">
              Mulai Belanja
            </Link>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {orders.map((order) => (
            <article
              key={order.id}
              className="p-4 sm:p-5 bg-surface-50 rounded-xl border border-surface-150"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-dashed border-surface-200">
                <div>
                  <h2 className="text-base font-medium text-ink-primary tabular-nums">
                    Pesanan #{order.id}
                  </h2>
                  <p className="text-xs text-ink-secondary mt-0.5">{formatDateTime(order.created_at)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.status} />
                  <span className="price-line text-base font-medium text-ink-primary">
                    {formatRupiah(order.total)}
                  </span>
                </div>
              </div>

              <ul className="mt-3 flex flex-col gap-1.5">
                {order.items?.map((item, idx) => (
                  <li
                    key={`${order.id}-${item.productId}-${idx}`}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-ink-primary">
                      {item.productName}{' '}
                      <span className="text-ink-secondary tabular-nums">x{item.qty}</span>
                    </span>
                    <span className="text-ink-secondary tabular-nums">
                      {formatRupiah(item.price * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
