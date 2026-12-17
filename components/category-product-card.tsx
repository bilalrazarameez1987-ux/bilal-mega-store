"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/components/store-provider";
import { CartIcon, StarIcon, WhatsAppIcon } from "@/components/icons";
import { formatPrice, type CatalogProduct } from "@/lib/catalog";
import { FALLBACK_PRODUCT_IMAGE, normalizeImageSrc } from "@/lib/products";
import { whatsappUrl } from "@/lib/whatsapp";

function specLine(product: CatalogProduct): string {
  switch (product.category) {
    case "watches":
      return [product.strapMaterial, product.movement].filter(Boolean).join(" · ");
    case "rings":
      return [product.material, product.ringSize ? `Size ${product.ringSize}` : null].filter(Boolean).join(" · ");
    case "headphones":
      return product.headphoneType ?? "";
    case "clothes": {
      const sizeLabel = product.sizes && product.sizes.length > 0 ? `Sizes ${product.sizes.join(", ")}` : null;
      return [product.genderFit, sizeLabel].filter(Boolean).join(" · ");
    }
    case "shoes":
      return [product.style, product.shoeSize ? `Size ${product.shoeSize}` : null].filter(Boolean).join(" · ");
    case "attar-perfume":
      return "";
  }
}

export function CategoryProductCard({
  product,
  priority = false,
}: {
  product: CatalogProduct;
  priority?: boolean;
}) {
  const { addToCart } = useStore();
  const [imageSrc, setImageSrc] = useState(() => normalizeImageSrc(product.image));
  const discount =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  useEffect(() => {
    setImageSrc(normalizeImageSrc(product.image));
  }, [product.image]);

  const spec = specLine(product);
  const message = `Assalamualaikum! I'm interested in ${product.name} (${formatPrice(product.price)}). Is it available?`;

  return (
    <article className="product-card category-product-card">
      <div className="product-media">
        {imageSrc ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={imageSrc}
            alt={product.name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            className="product-image"
            onError={() => {
              if (FALLBACK_PRODUCT_IMAGE && imageSrc !== FALLBACK_PRODUCT_IMAGE) {
                setImageSrc(FALLBACK_PRODUCT_IMAGE);
              }
            }}
          />
        ) : null}
        {product.badge && (
          <span className={`product-badge${product.inStock ? "" : " badge-muted"}`}>
            {product.inStock ? product.badge : "Sold out"}
          </span>
        )}
        {!product.badge && !product.inStock && (
          <span className="product-badge badge-muted">Sold out</span>
        )}
        {discount > 0 && product.inStock && <span className="discount-badge">-{discount}%</span>}
      </div>

      <div className="product-body">
        <p className="product-brand">{product.brand}</p>
        <h3 className="product-name">{product.name}</h3>

        <div className="product-rating" aria-label={`Rated ${product.rating} out of 5 from ${product.reviews} reviews`}>
          <div className="stars" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <StarIcon
                key={index}
                className={`star-icon${index < Math.round(product.rating) ? "" : " star-empty"}`}
              />
            ))}
          </div>
          <span>{product.rating.toFixed(1)} ({product.reviews})</span>
        </div>

        {spec && <p className="product-spec">{spec}</p>}

        <div className="product-price">
          <strong>{formatPrice(product.price)}</strong>
          {product.oldPrice && <s>{formatPrice(product.oldPrice)}</s>}
        </div>

        <div className="product-actions">
          <button
            type="button"
            className="button button-primary add-to-cart"
            onClick={() => addToCart(product)}
            disabled={!product.inStock}
          >
            <CartIcon className="button-icon" />
            {product.inStock ? "Add to cart" : "Out of stock"}
          </button>
          <a
            href={whatsappUrl(message)}
            target="_blank"
            rel="noopener noreferrer"
            className="button button-icon-only"
            aria-label={`Ask about ${product.name} on WhatsApp`}
            title="Ask on WhatsApp"
          >
            <WhatsAppIcon className="button-icon" />
          </a>
        </div>
      </div>
    </article>
  );
}
