"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useStore } from "@/components/store-provider";
import { CartIcon, StarIcon, WhatsAppIcon } from "@/components/icons";
import {
  discountPercent,
  formatPrice,
  type Product,
} from "@/lib/products";
import { whatsappUrl } from "@/lib/whatsapp";

const FALLBACK_IMAGE = "/images/watch-black.jpeg";

/** Accepts local paths, absolute URLs and data/blob uploads. */
export function normalizeImageSrc(src: string): string {
  const value = src.trim();
  if (!value) return FALLBACK_IMAGE;
  if (
    value.startsWith("/") ||
    value.startsWith("data:") ||
    value.startsWith("blob:") ||
    value.startsWith("http://") ||
    value.startsWith("https://")
  ) {
    return value;
  }
  // Tolerate "images/watch.jpg" entered without the leading slash.
  return `/${value}`;
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { addToCart } = useStore();
  const [imageSrc, setImageSrc] = useState(() => normalizeImageSrc(product.image));
  const discount = discountPercent(product);

  useEffect(() => {
    setImageSrc(normalizeImageSrc(product.image));
  }, [product.image]);

  const message = `Assalamualaikum! I'm interested in ${product.name} (${formatPrice(product.price)}). Is it available?`;

  return (
    <article className="product-card">
      <div className="product-media">
        <Image
          src={imageSrc}
          alt={product.name}
          fill
          priority={priority}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="product-image"
          // Data/blob uploads are local image data, and remote URLs may block or
          // fail Next's server-side optimizer. Serve them directly instead.
          unoptimized={
            imageSrc.startsWith("data:") ||
            imageSrc.startsWith("blob:") ||
            imageSrc.startsWith("http://") ||
            imageSrc.startsWith("https://")
          }
          onError={() => {
            if (imageSrc !== FALLBACK_IMAGE) setImageSrc(FALLBACK_IMAGE);
          }}
        />
        {product.badge && (
          <span className={`product-badge${product.inStock ? "" : " badge-muted"}`}>
            {product.inStock ? product.badge : "Sold out"}
          </span>
        )}
        {!product.badge && !product.inStock && (
          <span className="product-badge badge-muted">Sold out</span>
        )}
        {discount > 0 && product.inStock && (
          <span className="discount-badge">-{discount}%</span>
        )}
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

        <p className="product-description">{product.description}</p>

        <ul className="feature-tags" aria-label="Product highlights">
          {product.features.slice(0, 2).map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>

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
