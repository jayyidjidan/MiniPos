import { useState } from 'react';
import { formatRupiah } from '../lib/format';

export function ProductCard({ product, qty, canPurchase, onIncrement, onDecrement, onRequireLogin }) {
  const [imgFailed, setImgFailed] = useState(false);
  const outOfStock = product.stock <= 0;
  const atLimit = qty >= product.stock;

  const showFallback = !product.image_url || imgFailed;

  return (
    <article className="flex flex-col bg-surface-0 rounded-lg border border-surface-150 overflow-hidden">
      <div className="relative w-full aspect-[4/3] bg-surface-100 overflow-hidden">
        {showFallback ? (
          <div className="w-full h-full flex items-center justify-center px-3 text-center text-sm font-medium text-ink-secondary">
            {product.name}
          </div>
        ) : (
          <img
            src={product.image_url}
            alt={product.name}
            width="400"
            height="300"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
        {outOfStock && (
          <span className="absolute top-2 right-2 px-2 py-0.5 text-xs font-medium rounded-sm bg-ink-primary text-surface-0">
            Habis
          </span>
        )}
      </div>

      <div className="flex flex-col flex-1 p-3.5">
        <div className="flex-1">
          <h2 className="text-[15px] font-medium text-ink-primary leading-snug">{product.name}</h2>
          <p className="mt-1 text-[13px] text-ink-secondary line-clamp-2 min-h-[2.3rem]">
            {product.description || 'Tanpa deskripsi.'}
          </p>
          <p className="mt-1.5 text-xs text-ink-secondary tabular-nums">
            {outOfStock ? 'Stok habis' : `Stok: ${product.stock}`}
          </p>
        </div>

        <div className="mt-3 pt-3 border-t border-surface-150 flex items-center justify-between gap-2">
          <span className="price-line text-sm font-medium text-ink-primary">
            {formatRupiah(product.price)}
          </span>

          {outOfStock ? (
            <button
              type="button"
              disabled
              className="btn-base btn-secondary min-h-[36px] md:min-h-[32px] px-3 text-xs"
            >
              Habis
            </button>
          ) : !canPurchase ? (
            <button
              type="button"
              onClick={onRequireLogin}
              className="btn-base btn-primary min-h-[36px] md:min-h-[32px] px-3 text-xs"
            >
              Tambah
            </button>
          ) : qty > 0 ? (
            <div className="inline-flex items-center gap-2" role="group" aria-label={`Jumlah ${product.name}`}>
              <button
                type="button"
                onClick={() => onDecrement(product)}
                aria-label={`Kurangi ${product.name}`}
                className="stepper-btn stepper-minus"
              >
                -
              </button>
              <span className="min-w-[1.25rem] text-center text-sm font-medium tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                disabled={atLimit}
                onClick={() => onIncrement(product)}
                aria-label={`Tambah ${product.name}`}
                className="stepper-btn stepper-plus"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onIncrement(product)}
              aria-label={`Tambah ${product.name} ke keranjang`}
              className="btn-base btn-primary min-h-[36px] md:min-h-[32px] px-3 text-xs"
            >
              + Tambah
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
