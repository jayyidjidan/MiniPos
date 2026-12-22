import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatRupiah } from '../lib/format';

export function CartPanel() {
  const { items, totalItems, totalAmount, updateQty, removeItem } = useCart();
  const { isAuthenticated } = useAuth();

  return (
    <aside
      aria-label="Ringkasan keranjang"
      className="bg-surface-50 rounded-xl border border-surface-150 p-5 flex flex-col gap-4 self-start lg:sticky lg:top-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-ink-primary">Keranjang</h2>
        <span className="text-xs text-ink-secondary tabular-nums">{totalItems} item</span>
      </div>

      {!isAuthenticated ? (
        <div className="rounded-lg bg-surface-0 border border-surface-150 p-4 text-sm text-ink-secondary">
          <p>Masuk ke akun Anda untuk mulai menyimpan barang ke keranjang dan melanjutkan checkout.</p>
          <Link to="/login" className="btn-base btn-primary w-full mt-4">
            Masuk untuk Belanja
          </Link>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg bg-surface-0 border border-surface-150 p-4 text-sm text-ink-secondary">
          Keranjang masih kosong. Pilih produk dari katalog untuk membuat pesanan baru.
        </div>
      ) : (
        <>
          <ul className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
            {items.map((item) => (
              <li
                key={item.productId}
                className="flex items-center gap-3 p-2.5 bg-surface-0 rounded-lg border border-surface-150"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink-primary truncate">{item.name}</p>
                  <p className="text-xs text-ink-secondary tabular-nums">
                    {formatRupiah(item.price)} x {item.qty}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, item.qty - 1)}
                      aria-label={`Kurangi ${item.name}`}
                      className="stepper-btn stepper-minus"
                    >
                      -
                    </button>
                    <span className="min-w-[1.25rem] text-center text-xs font-medium tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      disabled={item.qty >= item.stock}
                      onClick={() => updateQty(item.productId, item.qty + 1)}
                      aria-label={`Tambah ${item.name}`}
                      className="stepper-btn stepper-plus"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      className="ml-auto text-xs text-[#991B1B] hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="price-line text-[13px] font-medium text-ink-primary">
                    {formatRupiah(item.price * item.qty)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="bg-surface-0 rounded-xl border border-surface-150 p-4">
            <div className="flex items-center justify-between text-sm text-ink-secondary pb-2">
              <span>Jumlah barang</span>
              <span className="tabular-nums text-ink-primary">{totalItems}</span>
            </div>
            <hr className="my-2 border-0 border-t border-dashed border-surface-200" />
            <div className="flex items-center justify-between pt-1">
              <span className="text-sm font-medium text-ink-primary">Total</span>
              <span className="price-line text-base font-semibold text-ink-primary">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            <Link to="/cart" className="btn-base btn-primary w-full mt-4">
              Lanjut ke Checkout
            </Link>
          </div>
        </>
      )}
    </aside>
  );
}
