import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import { formatRupiah } from '../lib/format';
import { ProductFormModal } from '../components/ProductFormModal';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';

export function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/api/products?page=${page}`);
      setProducts(data.data || []);
      setTotal(Number(data.total) || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  function openAddModal() {
    setEditingProduct(null);
    setActionError('');
    setActionMessage('');
    setModalOpen(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setActionError('');
    setActionMessage('');
    setModalOpen(true);
  }

  async function handleSaveProduct(payload) {
    setSubmitting(true);
    setActionError('');
    setActionMessage('');
    try {
      if (editingProduct) {
        await apiFetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setActionMessage(`Produk "${payload.name}" berhasil diperbarui.`);
      } else {
        await apiFetch('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setActionMessage(`Produk "${payload.name}" berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteProduct(product) {
    const confirmed = window.confirm(
      `Nonaktifkan produk "${product.name}"? Riwayat pesanan sebelumnya tetap tersimpan.`
    );
    if (!confirmed) return;

    setActionError('');
    setActionMessage('');
    try {
      await apiFetch(`/api/products/${product.id}`, { method: 'DELETE' });
      setActionMessage(`Produk "${product.name}" dihapus dari katalog aktif.`);
      await loadProducts();
    } catch (err) {
      setActionError(err.message);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <section aria-labelledby="admin-products-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h1 id="admin-products-heading" className="text-2xl font-medium text-ink-primary leading-tight">
            Kelola Produk
          </h1>
          <p className="text-sm text-ink-secondary mt-1 tabular-nums">
            {total} produk aktif dalam katalog.
          </p>
        </div>
        <button type="button" onClick={openAddModal} className="btn-base btn-primary">
          + Tambah Produk
        </button>
      </div>

      {actionMessage && (
        <div
          role="status"
          className="mb-4 p-3 rounded-md bg-[#EEFBE0] border border-[#9CBF1A] text-sm text-[#2F5A0B]"
        >
          {actionMessage}
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-md bg-[#FEF2F2] border border-[#DC2626] text-sm text-[#991B1B]"
        >
          {actionError}
        </div>
      )}

      {loading ? (
        <LoadingState message="Memuat daftar produk..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProducts} />
      ) : products.length === 0 ? (
        <EmptyState
          title="Belum ada produk aktif"
          description="Tambahkan produk pertama agar pembeli dapat melihatnya di katalog."
          action={
            <button type="button" onClick={openAddModal} className="btn-base btn-primary">
              + Tambah Produk
            </button>
          }
        />
      ) : (
        <div className="bg-surface-50 rounded-xl border border-surface-150 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-200 text-xs font-medium text-ink-secondary">
                  <th className="py-3 px-4">Produk</th>
                  <th className="py-3 px-4 whitespace-nowrap">Harga</th>
                  <th className="py-3 px-4 whitespace-nowrap">Stok</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-150 bg-surface-0">
                {products.map((product) => (
                  <tr key={product.id}>
                    <td className="py-3 px-4 min-w-[220px]">
                      <div className="flex items-center gap-3">
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.name}
                            width="48"
                            height="48"
                            className="w-12 h-12 rounded-md object-cover bg-surface-100 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md bg-surface-100 shrink-0" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink-primary">{product.name}</p>
                          <p className="text-xs text-ink-secondary line-clamp-1">
                            {product.description || 'Tanpa deskripsi.'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="price-line text-sm font-medium text-ink-primary">
                        {formatRupiah(product.price)}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-sm font-medium tabular-nums ${
                          product.stock === 0 ? 'text-[#991B1B]' : 'text-ink-primary'
                        }`}
                      >
                        {product.stock === 0 ? 'Habis (0)' : product.stock}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="btn-base btn-secondary btn-compact px-3 text-xs"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product)}
                          className="btn-base btn-danger btn-compact px-3 text-xs"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="Navigasi halaman produk"
              className="p-3 border-t border-surface-150 flex items-center justify-between gap-2 bg-surface-50"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="btn-base btn-secondary btn-compact"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-ink-secondary tabular-nums">
                Halaman {page} dari {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="btn-base btn-secondary btn-compact"
              >
                Berikutnya
              </button>
            </nav>
          )}
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        initialProduct={editingProduct}
        submitting={submitting}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveProduct}
      />
    </section>
  );
}
