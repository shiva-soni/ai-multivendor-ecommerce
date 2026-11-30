
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

const statusSteps = ["pending", "confirmed", "shipped", "delivered"];

export default function SellerOrders({ token }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  async function loadOrders() {
    try {
      setError("");
      const data = await apiRequest("/orders/seller", {}, token);
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || "Orders load nahi ho sake.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadOrders();
  }, [token]);

  async function updateStatus(order) {
    const currentStatus = (order.status || "pending").toLowerCase();
    const currentIndex = statusSteps.indexOf(currentStatus);

    if (currentIndex === -1 || currentIndex >= statusSteps.length - 1) {
      return;
    }

    const nextStatus = statusSteps[currentIndex + 1];

    try {
      setBusyId(order._id);
      setError("");

      await apiRequest(
        `/orders/${order._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: nextStatus }),
        },
        token
      );

      await loadOrders();
    } catch (err) {
      setError(err.message || "Status update nahi ho saka.");
    } finally {
      setBusyId("");
    }
  }

  if (loading) {
    return <div className="seller-orders-page">Loading orders...</div>;
  }

  return (
    <div className="seller-orders-page">
      <h2>Customer Orders</h2>
      <p>Manage orders and update their delivery progress.</p>

      {error && <p className="orders-error">{error}</p>}

      {orders.length === 0 ? (
        <div className="empty-orders">
          <h3>No orders received yet</h3>
          <p>Customer orders will appear here.</p>
        </div>
      ) : (
        orders.map((order) => {
          const currentStatus = (order.status || "pending").toLowerCase();
          const currentIndex = statusSteps.indexOf(currentStatus);
          const nextStatus =
            currentIndex >= 0 && currentIndex < statusSteps.length - 1
              ? statusSteps[currentIndex + 1]
              : null;

          return (
            <article className="seller-order-card" key={order._id}>
              <div className="seller-order-top">
                <div>
                  <strong>Order ID</strong>
                  <p className="seller-order-id">{order._id}</p>
                  <small>
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleString("en-IN")
                      : ""}
                  </small>
                </div>

                <span className={`order-status ${currentStatus}`}>
                  {currentStatus}
                </span>
              </div>

              <div className="seller-customer-info">
                <strong>Customer</strong>
                <p>{order.customer?.name || "Customer"}</p>
                <p>{order.customer?.email || ""}</p>
              </div>

              <div className="seller-order-products">
                {(order.items || []).map((item, index) => (
                  <div
                    className="seller-order-product"
                    key={item._id || item.product || index}
                  >
                    <span>{item.name || item.product?.name || "Product"}</span>
                    <span>
                      {item.quantity} × ₹{Number(item.price || 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="seller-order-bottom">
                <div>
                  <strong>Total: ₹{Number(order.totalAmount || 0).toFixed(2)}</strong>
                  <p>Payment: {order.paymentMethod || "COD"}</p>
                </div>

                {nextStatus ? (
                  <button
                    className="update-order-status-button"
                    disabled={busyId === order._id}
                    onClick={() => updateStatus(order)}
                  >
                    {busyId === order._id
                      ? "Updating..."
                      : `Mark as ${nextStatus}`}
                  </button>
                ) : (
                  <span className="order-completed-label">
                    Order completed
                  </span>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
