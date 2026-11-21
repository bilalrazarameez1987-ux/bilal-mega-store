"use client";

import { useCallback, useEffect, useState } from "react";
import { requestJson } from "@/lib/api-client";
import { normalizeAdminOrder, type AdminOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { ReceiptIcon, RefreshIcon } from "./admin-icons";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" });
}

export function OrdersView() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await requestJson<unknown[]>("/api/admin/orders?limit=100");
      if (!Array.isArray(data)) throw new Error("Unexpected orders response.");
      setOrders(
        data
          .map(normalizeAdminOrder)
          .filter((order): order is AdminOrder => order !== null),
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="admin-products-view">
      <div className="admin-page-head">
        <div>
          <p className="admin-eyebrow">Sales</p>
          <h1>Orders</h1>
          <p>Recent website orders, newest first.</p>
        </div>
        <div className="admin-orders-head-actions">
          <span className="admin-results-pill">{orders.length} orders</span>
          <button
            type="button"
            className="admin-icon-btn"
            onClick={() => void load()}
            disabled={loading}
            aria-label="Refresh orders"
            title="Refresh orders"
          >
            <RefreshIcon className="admin-icon" />
          </button>
        </div>
      </div>

      {error ? (
        <div className="admin-alert" role="alert">
          {error}
        </div>
      ) : null}

      <section className="admin-panel admin-table-panel">
        {loading && orders.length === 0 ? (
          <div className="admin-empty-small">Loading orders…</div>
        ) : orders.length === 0 ? (
          <div className="admin-empty">
            <span className="admin-empty-icon">
              <ReceiptIcon className="admin-icon-large" />
            </span>
            <h2>No orders yet</h2>
            <p>Placed orders will appear here as soon as a customer checks out.</p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Contact / Delivery</th>
                  <th>Items</th>
                  <th>Subtotal</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.orderId}>
                    <td data-label="Order">
                      <strong className="admin-order-id">{order.orderId}</strong>
                      <span className="admin-order-date">{formatDate(order.createdAt)}</span>
                    </td>
                    <td data-label="Customer">
                      <strong>{order.customer.name || "—"}</strong>
                    </td>
                    <td data-label="Contact / Delivery">
                      <span className="admin-order-contact">{order.customer.phone || "—"}</span>
                      {order.customer.address ? (
                        <span className="admin-order-address">{order.customer.address}</span>
                      ) : null}
                      {order.customer.notes ? (
                        <span className="admin-order-address">{order.customer.notes}</span>
                      ) : null}
                    </td>
                    <td data-label="Items">
                      <ul className="admin-order-items">
                        {order.items.map((item, index) => (
                          <li key={`${item.productId ?? item.name}-${index}`}>
                            {item.name} <small>x{item.quantity}</small>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td data-label="Subtotal">
                      <strong className="admin-price">{formatPrice(order.subtotal)}</strong>
                    </td>
                    <td data-label="Status">
                      <span className="admin-status in-stock">
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
