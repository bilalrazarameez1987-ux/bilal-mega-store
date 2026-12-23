"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useStore } from "@/components/store-provider";
import { useProducts } from "@/components/product-provider";
import {
  CheckIcon,
  CloseIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
  WhatsAppIcon,
} from "@/components/icons";
import { formatPrice } from "@/lib/products";
import { orderConfirmationMessage, type OrderConfirmation } from "@/lib/orders";
import { whatsappUrl } from "@/lib/whatsapp";

function validateCustomer(name: string, phone: string): string | null {
  if (!name) return "Please enter your name to place the order.";
  if (!phone) return "Please enter your phone number.";
  if (phone.replace(/\D/g, "").length < 7) return "Please enter a valid phone number.";
  return null;
}

function formatOrderDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
}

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
    recentOrders,
    rememberOrder,
  } = useStore();
  const { refresh: refreshProducts } = useProducts();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isCartOpen) {
      setConfirmation(null);
      setError(null);
    }
  }, [isCartOpen]);

  useEffect(() => {
    if (confirmation) confirmationRef.current?.focus();
  }, [confirmation]);

  if (!isCartOpen) return null;

  async function handleCheckout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || items.length === 0) return;

    const name = customerName.trim();
    const phone = customerPhone.trim();
    const address = customerAddress.trim();
    const notes = customerNotes.trim();
    const validationError = validateCustomer(name, phone);
    if (validationError) {
      setError(validationError);
      notify(validationError);
      return;
    }

    setSending(true);
    setError(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name, phone, address, notes },
          items: items.map((line) => ({
            productId: line.productId,
            name: line.product.name,
            quantity: line.quantity,
            price: line.product.price,
          })),
        }),
      });

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(errorBody?.error || "We could not place your order. Please try again.");
      }

      const order = (await response.json()) as OrderConfirmation;

      rememberOrder(order);
      clearCart();
      setCustomerName("");
      setCustomerPhone("");
      setCustomerAddress("");
      setCustomerNotes("");
      void refreshProducts();
      setConfirmation(order);
      notify(`Order ${order.orderId} confirmed`);
    } catch (caught) {
      const message =
        caught instanceof Error
          ? caught.message
          : "We could not place your order. Please try again.";
      setError(message);
      notify("Order could not be placed. Please try again.");
    } finally {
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
            <p className="eyebrow">{confirmation ? "Thank you" : "Your selection"}</p>
            <h2 id="cart-title">
              {confirmation ? "Order confirmed" : `Shopping cart (${itemCount})`}
            </h2>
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

        {confirmation ? (
          <>
            <div
              className="drawer-items order-confirmation"
              ref={confirmationRef}
              tabIndex={-1}
              role="status"
              aria-live="polite"
              aria-labelledby="confirmation-title"
            >
              <span className="confirmation-icon" aria-hidden="true">
                <CheckIcon className="confirmation-check" />
              </span>
              <h3 id="confirmation-title">Order Confirmed</h3>
              <p className="confirmation-intro">
                Your order has been placed on the website. We will confirm availability and
                delivery shortly.
              </p>

              <dl className="confirmation-meta">
                <div>
                  <dt>Order reference</dt>
                  <dd>{confirmation.orderId}</dd>
                </div>
                <div>
                  <dt>Placed on</dt>
                  <dd>{formatOrderDate(confirmation.createdAt)}</dd>
                </div>
              </dl>

              <h4>Items</h4>
              <ul className="confirmation-items">
                {confirmation.items.map((item, index) => (
                  <li key={`${item.productId ?? item.name}-${index}`}>
                    <span>
                      {item.name} <small>x{item.quantity}</small>
                    </span>
                    <strong>{formatPrice(item.lineTotal)}</strong>
                  </li>
                ))}
              </ul>

              <div className="subtotal-row confirmation-total">
                <span>
                  Subtotal ({confirmation.itemCount}{" "}
                  {confirmation.itemCount === 1 ? "item" : "items"})
                </span>
                <strong>{formatPrice(confirmation.subtotal)}</strong>
              </div>

              <div className="confirmation-customer">
                <h4>Delivery details</h4>
                <p>
                  <strong>{confirmation.customer.name}</strong>
                </p>
                <p>{confirmation.customer.phone}</p>
                {confirmation.customer.address ? <p>{confirmation.customer.address}</p> : null}
                {confirmation.customer.notes ? <p>{confirmation.customer.notes}</p> : null}
              </div>
            </div>

            <div className="drawer-footer confirmation-footer">
              <a
                href={whatsappUrl(orderConfirmationMessage(confirmation))}
                target="_blank"
                rel="noopener noreferrer"
                className="button button-primary checkout-button"
              >
                <WhatsAppIcon className="button-icon" />
                Confirm on WhatsApp
              </a>
              <p className="drawer-note">Optional — your order is already placed.</p>
              <button type="button" className="text-button" onClick={closeCart}>
                Continue shopping
              </button>
            </div>
          </>
        ) : items.length === 0 ? (
          <div className="drawer-items empty-with-history">
            <div className="drawer-empty">
              <span aria-hidden="true">🛒</span>
              <h3>Your cart is empty</h3>
              <p>Browse the collection and add a watch you love.</p>
              <button type="button" className="button button-primary" onClick={closeCart}>
                Continue shopping
              </button>
            </div>

            {recentOrders.length > 0 ? (
              <section className="recent-orders" aria-labelledby="recent-orders-title">
                <h4 id="recent-orders-title">Recent orders</h4>
                {recentOrders.slice(0, 5).map((order) => (
                  <div className="recent-order" key={order.orderId}>
                    <div className="recent-order-details">
                      <strong>{order.orderId}</strong>
                      <span>
                        {formatPrice(order.subtotal)} · {formatOrderDate(order.createdAt)}
                      </span>
                    </div>
                    <a
                      href={whatsappUrl(orderConfirmationMessage(order))}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Confirm order ${order.orderId} on WhatsApp`}
                    >
                      <WhatsAppIcon className="button-icon" />
                      <span>Confirm</span>
                    </a>
                  </div>
                ))}
              </section>
            ) : null}
          </div>
        ) : (
          <>
            <div className="drawer-items">
              {items.map((line) => (
                <div className="cart-line" key={line.productId}>
                  <div className="cart-line-details">
                    <p className="product-brand">{line.product.brand}</p>
                    <h3>{line.product.name}</h3>
                    <strong>{formatPrice(line.product.price * line.quantity)}</strong>
                    {line.quantity > 1 && (
                      <span className="cart-line-unit">{formatPrice(line.product.price)} each</span>
                    )}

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

              <form className="checkout-details" onSubmit={handleCheckout} noValidate>
                <label>
                  <span>Your name</span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder="e.g. Ali"
                    autoComplete="name"
                    maxLength={100}
                    required
                    aria-invalid={error !== null}
                    aria-describedby={error ? "checkout-error" : undefined}
                  />
                </label>
                <label>
                  <span>Phone / WhatsApp</span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="03XX-XXXXXXX"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={40}
                    required
                    aria-invalid={error !== null}
                    aria-describedby={error ? "checkout-error" : undefined}
                  />
                </label>
                <label className="checkout-address">
                  <span>Delivery address <small>(optional)</small></span>
                  <textarea
                    value={customerAddress}
                    onChange={(event) => setCustomerAddress(event.target.value)}
                    placeholder="Area, street or landmark"
                    autoComplete="street-address"
                    maxLength={500}
                    rows={2}
                  />
                </label>
                <label className="checkout-address">
                  <span>Order notes <small>(optional)</small></span>
                  <textarea
                    value={customerNotes}
                    onChange={(event) => setCustomerNotes(event.target.value)}
                    placeholder="Anything we should know?"
                    maxLength={500}
                    rows={2}
                  />
                </label>

                {error ? (
                  <p className="checkout-error" id="checkout-error" role="alert">
                    {error}
                  </p>
                ) : null}

                <p className="drawer-note">
                  Your order is placed on this website. WhatsApp is only for optional confirmation.
                </p>
                <button
                  type="submit"
                  className="button button-primary checkout-button"
                  disabled={sending}
                  aria-disabled={sending}
                >
                  {sending ? "Placing order..." : "Place order"}
                </button>
                <button type="button" className="text-button" onClick={clearCart}>
                  Clear cart
                </button>
              </form>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
