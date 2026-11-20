"use client";

import { useState, type MouseEvent } from "react";
import { useStore } from "@/components/store-provider";
import { CloseIcon, MinusIcon, PlusIcon, TrashIcon, WhatsAppIcon } from "@/components/icons";
import { formatPrice } from "@/lib/products";
import { whatsappUrl } from "@/lib/whatsapp";

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    notify,
  } = useStore();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [sending, setSending] = useState(false);

  if (!isCartOpen) return null;

  const orderLines = items
    .map(
      (line, index) =>
        `${index + 1}. ${line.product.name} x${line.quantity} — ${formatPrice(
          line.product.price * line.quantity,
        )}`,
    )
    .join("\n");

  const customerLines = [
    customerName.trim() ? `Customer: ${customerName.trim()}` : "",
    customerPhone.trim() ? `Phone: ${customerPhone.trim()}` : "",
  ].filter(Boolean);

  const checkoutMessage =
    `Assalamualaikum! I would like to place this order from Bilal Mega Store:\n\n` +
    `${customerLines.length ? `${customerLines.join("\n")}\n\n` : ""}` +
    `${orderLines}\n\nSubtotal: ${formatPrice(subtotal)}\n\n` +
    `Please confirm availability and delivery details.`;

  async function handleCheckout(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    if (sending) return;

    setSending(true);

    // Open the tab from the user gesture so popup blockers do not stop it.
    const whatsappTab = window.open("about:blank", "_blank");
    if (whatsappTab) whatsappTab.opener = null;

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          items: items.map((line) => ({
            name: line.product.name,
            quantity: line.quantity,
            price: line.product.price,
          })),
        }),
      });

      if (!response.ok) throw new Error("Notification request failed");

      notify("Order notification sent. Opening WhatsApp...");
    } catch {
      // WhatsApp remains the source of truth — never block an order because ntfy failed.
      notify("Notification could not be sent, but WhatsApp is still opening.");
    } finally {
      const url = whatsappUrl(checkoutMessage);
      if (whatsappTab && !whatsappTab.closed) {
        whatsappTab.location.href = url;
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      setSending(false);
    }
  }

  return (
    <div className="drawer-layer">
      <div className="drawer-backdrop" onClick={closeCart} aria-hidden="true" />

      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
      >
        <div className="drawer-header">
          <div>
            <p className="eyebrow">Your selection</p>
            <h2 id="cart-title">Shopping cart ({itemCount})</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={closeCart}
            aria-label="Close cart"
            autoFocus
          >
            <CloseIcon className="menu-icon" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="drawer-empty">
            <span aria-hidden="true">🛒</span>
            <h3>Your cart is empty</h3>
            <p>Browse the collection and add a watch you love.</p>
            <button type="button" className="button button-primary" onClick={closeCart}>
              Continue shopping
            </button>
          </div>
        ) : (
          <>
            <div className="drawer-items">
              {items.map((line) => (
                <div className="cart-line" key={line.productId}>
                  <div className="cart-line-details">
                    <p className="product-brand">{line.product.brand}</p>
                    <h3>{line.product.name}</h3>
                    <strong>{formatPrice(line.product.price)}</strong>

                    <div className="cart-line-controls">
                      <div className="quantity-control">
                        <button
                          type="button"
                          onClick={() => updateQuantity(line.productId, line.quantity - 1)}
                          aria-label={`Decrease quantity of ${line.product.name}`}
                        >
                          <MinusIcon className="quantity-icon" />
                        </button>
                        <span aria-live="polite">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(line.productId, line.quantity + 1)}
                          aria-label={`Increase quantity of ${line.product.name}`}
                          disabled={line.quantity >= 20}
                        >
                          <PlusIcon className="quantity-icon" />
                        </button>
                      </div>
                      <button
                        type="button"
                        className="remove-button"
                        onClick={() => removeFromCart(line.productId)}
                        aria-label={`Remove ${line.product.name} from cart`}
                      >
                        <TrashIcon className="remove-icon" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="drawer-footer">
              <div className="subtotal-row">
                <span>Subtotal</span>
                <strong>{formatPrice(subtotal)}</strong>
              </div>

              <div className="checkout-details">
                <label>
                  <span>Your name <small>(optional)</small></span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="e.g. Ali"
                    autoComplete="name"
                    maxLength={100}
                  />
                </label>
                <label>
                  <span>Phone / WhatsApp <small>(optional)</small></span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="03XX-XXXXXXX"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={40}
                  />
                </label>
              </div>

              <p className="drawer-note">
                Order alert is sent instantly. Delivery is confirmed on WhatsApp.
              </p>
              <a
                href={whatsappUrl(checkoutMessage)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleCheckout}
                aria-disabled={sending}
                className={`button button-primary checkout-button${sending ? " is-sending" : ""}`}
              >
                <WhatsAppIcon className="button-icon" />
                {sending ? "Sending order..." : "Checkout on WhatsApp"}
              </a>
              <button type="button" className="text-button" onClick={clearCart}>
                Clear cart
              </button>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
