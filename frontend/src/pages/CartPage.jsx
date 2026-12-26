import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { apiFetch } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { EmptyState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { CheckCircleIcon, ClockIcon, XCircleIcon } from '../components/Icons';
import { datadogRum } from '@datadog/browser-rum';

const PAYMENT_MODES = [
  { id: 'success', label: 'Sukses', hint: 'Langsung lunas dan stok berkurang', Icon: CheckCircleIcon },
  { id: 'failed', label: 'Gagal', hint: 'Pembayaran ditolak, stok tetap', Icon: XCircleIcon },
  { id: 'slow', label: 'Lambat', hint: 'Tunggu 3 detik lalu lunas', Icon: ClockIcon },
];

export function CartPage() {
  const { items, totalItems, totalAmount, updateQty, removeItem, clearCart } = useCart();
  const [paymentMode, setPaymentMode] = useState('success');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [lastOrder, setLastOrder] = useState(null);

  const selectedModeMeta = PAYMENT_MODES.find((m) => m.id === paymentMode) || PAYMENT_MODES[0];

  async function handleCheckout() {
  if (items.length === 0 || submitting) return;

  const operationName = 'complete_transaction';
  const operationKey = `checkout-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  const operationOptions = {
    operationKey,
    context: {
      payment_mode: paymentMode,
      item_count: items.length,
    },
  };

  datadogRum.startOperation(operationName, operationOptions);

  setError('');
  setLastOrder(null);
  setSubmitting(true);

  try {
    const payload = {
      items: items.map((item) => ({
        productId: item.productId,
        qty: item.qty,
      })),
      paymentMode,
    };

    const result = await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });

    setLastOrder(result.order);

    if (result.status === 'paid') {
      datadogRum.succeedOperation(operationName, operationOptions);
      clearCart();
    } else {
      datadogRum.failOperation(operationName, 'other', operationOptions);
    }
  } catch (err) {
    datadogRum.failOperation(operationName, 'error', operationOptions);
    setError(err.message);
  } finally {
    setSubmitting(false);
  }
}

  return (
    <section aria-labelledby="cart-heading">
      <div className="mb-5">
        <h1 id="cart-heading" className="text-2xl font-medium text-ink-primary leading-tight">
          Keranjang &amp; Checkout
        </h1>
        <p className="text-sm text-ink-secondary mt-1">
          Periksa jumlah item, pilih mode pembayaran tiruan, lalu selesaikan pesanan.
        </p>
      </div>

      {lastOrder && (
        <div
          role="status"
          className={`mb-5 p-4 rounded-xl border ${
            lastOrder.status === 'paid'
              ? 'bg-[#EEFBE0] border-[#9CBF1A] text-[#1A1A1A]'
              : 'bg-[#FEF2F2] border-[#DC2626] text-[#7F1D1D]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium">
                {lastOrder.status === 'paid'
                  ? `Pesanan #${lastOrder.id} berhasil dibayar.`
                  : `Pesanan #${lastOrder.id} gagal dibayar. Stok produk tidak berkurang.`}
              </p>
              <p className="text-sm mt-0.5 tabular-nums">
                Total: {formatRupiah(lastOrder.total)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={lastOrder.status} />
              <Link to="/orders" className="btn-base btn-secondary btn-compact">
                Lihat Riwayat
              </Link>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 p-4 rounded-xl bg-[#FEF2F2] border border-[#DC2626] text-sm text-[#991B1B]"
        >
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Keranjang kosong"
          description="Tambahkan produk dari katalog sebelum melakukan checkout."
          action={
            <Link to="/" className="btn-base btn-primary">
              Buka Katalog
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
          <div className="p-4 bg-surface-50 rounded-xl border border-surface-150">
            <h2 className="text-lg font-medium text-ink-primary mb-3">Daftar Barang</h2>
            <ul className="flex flex-col gap-2.5">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-surface-0 rounded-lg border border-surface-150"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        width="72"
                        height="72"
                        className="w-[72px] h-[72px] rounded-md object-cover bg-surface-100 shrink-0"
                      />
                    ) : (
                      <div className="w-[72px] h-[72px] rounded-md bg-surface-100 shrink-0 grid place-items-center text-[11px] text-ink-secondary px-1 text-center">
                        Produk
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-base font-medium text-ink-primary truncate">{item.name}</p>
                      <p className="text-sm text-ink-secondary tabular-nums">
                        {formatRupiah(item.price)} / item
                      </p>
                      <p className="text-xs text-ink-secondary mt-0.5 tabular-nums">
                        Sisa stok: {item.stock}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-150">
                    <div className="inline-flex items-center gap-2" role="group" aria-label={`Ubah jumlah ${item.name}`}>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => updateQty(item.productId, item.qty - 1)}
                        aria-label={`Kurangi ${item.name}`}
                        className="stepper-btn stepper-minus"
                      >
                        -
                      </button>
                      <span className="min-w-[1.5rem] text-center text-sm font-medium tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        disabled={submitting || item.qty >= item.stock}
                        onClick={() => updateQty(item.productId, item.qty + 1)}
                        aria-label={`Tambah ${item.name}`}
                        className="stepper-btn stepper-plus"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right min-w-[92px]">
                      <span className="price-line text-sm font-medium text-ink-primary">
                        {formatRupiah(item.price * item.qty)}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => removeItem(item.productId)}
                      className="btn-base btn-danger min-h-[36px] md:min-h-[32px] px-2.5 text-xs"
                    >
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <aside className="bg-surface-50 rounded-xl border border-surface-150 p-5 flex flex-col gap-4 self-start lg:sticky lg:top-6">
            <h2 className="text-lg font-medium text-ink-primary">Ringkasan Pembayaran</h2>

            <div>
              <p id="payment-mode-label" className="text-sm font-medium text-ink-primary mb-2">
                Mode pembayaran tiruan
              </p>
              <div
                role="radiogroup"
                aria-labelledby="payment-mode-label"
                className="segmented-tray"
              >
                {PAYMENT_MODES.map(({ id, label, Icon }) => {
                  const active = paymentMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={submitting}
                      onClick={() => setPaymentMode(id)}
                      className="segmented-item"
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-limebrand-700' : 'text-ink-secondary'}`} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-ink-secondary">{selectedModeMeta.hint}</p>
            </div>

            <div className="bg-surface-0 rounded-xl border border-surface-150 p-4">
              <div className="flex justify-between text-sm text-ink-secondary py-1">
                <span>Total item</span>
                <span className="tabular-nums text-ink-primary">{totalItems} barang</span>
              </div>
              <hr className="my-2 border-0 border-t border-dashed border-surface-200" />
              <div className="flex justify-between items-center py-1">
                <span className="text-sm font-medium text-ink-primary">Total bayar</span>
                <span className="price-line text-lg font-semibold text-ink-primary">
                  {formatRupiah(totalAmount)}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting || items.length === 0}
                onClick={handleCheckout}
                className="btn-base btn-primary w-full mt-4"
              >
                {submitting
                  ? paymentMode === 'slow'
                    ? 'Menunggu pembayaran (3 detik)...'
                    : 'Memproses pembayaran...'
                  : 'Bayar Sekarang'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
