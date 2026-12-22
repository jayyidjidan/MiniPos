import { useEffect, useRef, useState } from 'react';
import { CloseIcon } from './Icons';

export function ProductFormModal({ open, initialProduct, submitting, onClose, onSubmit }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [formError, setFormError] = useState('');
  const firstInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setName(initialProduct?.name || '');
    setDescription(initialProduct?.description || '');
    setPrice(initialProduct ? String(initialProduct.price) : '');
    setStock(initialProduct ? String(initialProduct.stock) : '0');
    setImageUrl(initialProduct?.image_url || '');
    setFormError('');
    setTimeout(() => firstInputRef.current?.focus(), 0);
  }, [open, initialProduct]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    const parsedPrice = Number(price);
    const parsedStock = Number(stock);

    if (trimmedName.length < 2) {
      setFormError('Nama produk minimal 2 karakter.');
      return;
    }
    if (!Number.isInteger(parsedPrice) || parsedPrice < 0) {
      setFormError('Harga harus berupa angka bulat rupiah minimal 0.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormError('Stok harus berupa angka bulat minimal 0.');
      return;
    }
    setFormError('');
    onSubmit({
      name: trimmedName,
      description: description.trim(),
      price: parsedPrice,
      stock: parsedStock,
      image_url: imageUrl.trim(),
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-ink-primary/40"
        onClick={() => {
          if (!submitting) onClose();
        }}
      />
      <div className="relative z-10 w-full max-w-lg bg-surface-0 rounded-xl border border-surface-150 shadow-window p-5 sm:p-6 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 id="product-modal-title" className="text-lg font-medium text-ink-primary">
            {initialProduct ? 'Ubah Produk' : 'Tambah Produk'}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Tutup dialog"
            className="btn-base btn-secondary px-2.5 min-h-[38px]"
          >
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {formError && (
            <div role="alert" className="p-3 rounded-md bg-[#FEF2F2] border border-[#DC2626] text-sm text-[#991B1B]">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="prod-name" className="block text-sm font-medium text-ink-primary mb-1">
              Nama produk
            </label>
            <input
              ref={firstInputRef}
              id="prod-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Susu Gula Aren"
              className="field-input"
              required
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-sm font-medium text-ink-primary mb-1">
              Deskripsi singkat
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Keterangan produk untuk pembeli"
              className="field-input py-2.5"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-price" className="block text-sm font-medium text-ink-primary mb-1">
                Harga (Rupiah)
              </label>
              <input
                id="prod-price"
                type="number"
                min="0"
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="22000"
                className="field-input tabular-nums"
                required
              />
            </div>

            <div>
              <label htmlFor="prod-stock" className="block text-sm font-medium text-ink-primary mb-1">
                Stok
              </label>
              <input
                id="prod-stock"
                type="number"
                min="0"
                step="1"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                placeholder="10"
                className="field-input tabular-nums"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="prod-img" className="block text-sm font-medium text-ink-primary mb-1">
              URL gambar
            </label>
            <input
              id="prod-img"
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://... atau /products/kopi-susu.svg"
              className="field-input"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="btn-base btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={submitting} className="btn-base btn-primary">
              {submitting ? 'Menyimpan...' : initialProduct ? 'Simpan Perubahan' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
