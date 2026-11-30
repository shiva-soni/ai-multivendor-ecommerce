
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import OrderTracking from "../components/OrderTracking";

export default function MyOrders({ token, onNavigate }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [reviews, setReviews] = useState({});
  const [reviewForms, setReviewForms] = useState({});
  const [reviewLoading, setReviewLoading] = useState("");
  const [reviewMessages, setReviewMessages] = useState({});
  const [myReviews, setMyReviews] = useState({});

  useEffect(() => {
    async function fetchOrders() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/orders/my", {}, token);
        const fetchedOrders = data.orders || [];
        setOrders(fetchedOrders);

        // Delivered orders ke products ke existing reviews load karo
        const deliveredProducts = fetchedOrders
          .filter((order) => (order.status || "").toLowerCase() === "delivered")
          .flatMap((order) => order.items || [])
          .map((item) => item.product?._id)
          .filter(Boolean);

        const uniqueProductIds = [...new Set(deliveredProducts)];

        const reviewResults = await Promise.all(
          uniqueProductIds.map(async (productId) => {
            try {
              const [allReviews, myReviewData] = await Promise.all([
                apiRequest(`/reviews/product/${productId}`),
                apiRequest(`/reviews/product/${productId}/mine`, {}, token),
              ]);

              return {
                productId,
                reviews: allReviews.reviews || [],
                myReview: myReviewData.review || null,
              };
            } catch (error) {
              console.error("Review loading failed:", error);
              return {
                productId,
                reviews: [],
                myReview: null,
              };
            }
          })
        );

        setReviews(
          Object.fromEntries(
            reviewResults.map((item) => [item.productId, item.reviews])
          )
        );

        setMyReviews(
          Object.fromEntries(
            reviewResults.map((item) => [item.productId, item.myReview])
          )
        );

        setReviews(Object.fromEntries(reviewResults));
      } catch (err) {
        setError(err.message || "Orders load nahi ho sake.");
      } finally {
        setLoading(false);
      }
    }

    if (token) {
      fetchOrders();
    } else {
      setError("Please sign in to view your orders.");
      setLoading(false);
    }
  }, [token]);

  function formatDate(date) {
    if (!date) return "Date unavailable";
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  async function handleCancelOrder(orderId) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );
    if (!confirmed) return;

    try {
      setCancellingId(orderId);
      setError("");

      await apiRequest(`/orders/${orderId}/cancel`, { method: "PATCH" }, token);

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          order._id === orderId ? { ...order, status: "cancelled" } : order
        )
      );
    } catch (err) {
      setError(err.message || "Order cancel nahi ho saka.");
    } finally {
      setCancellingId("");
    }
  }

  async function handleDeleteHistory(orderId) {
    const confirmed = window.confirm(
      "Remove this order from your history? The seller's order record will remain."
    );
    if (!confirmed) return;

    try {
      setDeletingId(orderId);
      setError("");

      await apiRequest(`/orders/${orderId}/history`, { method: "DELETE" }, token);

      setOrders((previousOrders) =>
        previousOrders.filter((order) => order._id !== orderId)
      );
    } catch (err) {
      setError(err.message || "Order history delete nahi hui.");
    } finally {
      setDeletingId("");
    }
  }

  function getStatusClass(status) {
    const value = (status || "Pending").toLowerCase();
    if (value === "delivered") return "delivered";
    if (value === "shipped") return "shipped";
    if (value === "cancelled") return "cancelled";
    return "pending";
  }

  function updateReviewForm(productId, field, value) {
    setReviewForms((previous) => ({
      ...previous,
      [productId]: {
        rating: 5,
        comment: "",
        ...previous[productId],
        [field]: value,
      },
    }));
  }

  async function handleSubmitReview(event, productId) {
    event.preventDefault();

    const form = reviewForms[productId] || { rating: 5, comment: "" };

    if (!form.comment.trim()) {
      setReviewMessages((previous) => ({
        ...previous,
        [productId]: "Please write a comment.",
      }));
      return;
    }

    try {
      setReviewLoading(productId);
      setReviewMessages((previous) => ({ ...previous, [productId]: "" }));

      const result = await apiRequest(
        "/reviews",
        {
          method: "POST",
          body: JSON.stringify({
            productId,
            rating: form.rating,
            comment: form.comment.trim(),
          }),
        },
        token
      );
      setMyReviews((previous) => ({
        ...previous,
        [productId]: result.review || {
          rating: form.rating,
          comment: form.comment.trim(),
        },
      }));


      setReviewMessages((previous) => ({
        ...previous,
        [productId]: result.message || "Review submitted successfully!",
      }));

      const updated = await apiRequest(`/reviews/product/${productId}`);
      setReviews((previous) => ({
        ...previous,
        [productId]: updated.reviews || [],
      }));

      setReviewForms((previous) => ({
        ...previous,
        [productId]: {
          ...form,
          comment: "",
        },
      }));
    } catch (err) {
      setReviewMessages((previous) => ({
        ...previous,
        [productId]: err.message || "Review submit nahi ho saka.",
      }));
    } finally {
      setReviewLoading("");
    }
  }

  if (loading) {
    return <div className="my-orders-page"><p>Loading your orders...</p></div>;
  }

  return (
    <div className="my-orders-page">
      <div className="my-orders-heading">
        <div>
          <h2>My Orders</h2>
          <p>Track and view your recent purchases.</p>
        </div>
        <button onClick={() => onNavigate("home")}>Continue Shopping</button>
      </div>

      {error && <p className="orders-error">{error}</p>}

      {!error && orders.length === 0 && (
        <div className="empty-orders">
          <h3>No orders yet</h3>
          <p>Your placed orders will appear here.</p>
          <button onClick={() => onNavigate("home")}>Start Shopping</button>
        </div>
      )}

      <div className="orders-list">
        {orders.map((order) => {
          const isDelivered = (order.status || "").toLowerCase() === "delivered";

          return (
            <article className="order-card" key={order._id}>
              <div className="order-card-header">
                <div>
                  <strong>Product(s)</strong>
                  {(order.items || []).map((item, index) => (
                    <p key={item._id || index}>
                      {item.name || item.product?.name || "Product"} × {item.quantity}
                    </p>
                  ))}
                  <small>Placed on: {formatDate(order.createdAt)}</small>
                </div>

                <span className={`order-status ${getStatusClass(order.status)}`}>
                  {order.status || "Pending"}
                </span>
                <OrderTracking status={order.status} />
              </div>

              <div className="order-products">
                {(order.items || []).map((item, index) => {
                  const product = item.product || {};
                  const productId = product._id;
                  const name = item.name || product.name || "Product";
                  const image = product.image || item.image || "";
                  const price = Number(item.price ?? product.price ?? 0);
                  const quantity = Number(item.quantity || 1);
                  const productReviews = productId ? reviews[productId] || [] : [];
                  /* const myReview = productReviews.find(
                    (review) =>
                      review.customer?._id ===
                      (JSON.parse(atob(token.split(".")[1])).id ||
                        JSON.parse(atob(token.split(".")[1]))._id)
                  ); */

                  const currentForm = reviewForms[productId] || {
                    rating: 5,
                    comment: "",
                  };

                  return (
                    <div className="order-product-review-wrapper" key={item._id || productId || index}>
                      <div className="order-product">
                        <div className="order-product-info">
                          {image ? (
                            <img src={image} alt={name} className="order-product-image" />
                          ) : (
                            <div className="order-product-image-placeholder">No Image</div>
                          )}
                          <div>
                            <strong>{name}</strong>
                            <p>Quantity: {quantity}</p>
                          </div>
                        </div>
                        <strong>₹{(price * quantity).toFixed(2)}</strong>
                      </div>

                      {isDelivered && productId && (
                        <div className="order-review-section">
                          <h4>Rate this product</h4>


                          {myReviews[productId] ? (
                            <div className="review-submitted-box">
                              <h4>✓ Review Submitted</h4>
                              <div className="review-stars">
                                {"★".repeat(myReviews[productId].rating)}
                                {"☆".repeat(5 - myReviews[productId].rating)}
                              </div>
                              <p>{myReviews[productId].comment}</p>
                              <small>Thank you for sharing your feedback!</small>
                            </div>
                          ) : (
                            <form onSubmit={(event) => handleSubmitReview(event, productId)}>
                              <h4>Rate this product</h4>

                              <div className="rating-selector">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    type="button"
                                    key={star}
                                    className={star <= currentForm.rating ? "star-active" : ""}
                                    onClick={() => updateReviewForm(productId, "rating", star)}
                                    aria-label={`${star} star rating`}
                                  >
                                    ★
                                  </button>
                                ))}
                              </div>

                              <textarea
                                value={currentForm.comment}
                                onChange={(event) =>
                                  updateReviewForm(productId, "comment", event.target.value)
                                }
                                placeholder="Share your experience with this product..."
                                maxLength={1000}
                                required
                              />

                              <button
                                type="submit"
                                className="review-submit-button"
                                disabled={reviewLoading === productId}
                              >
                                {reviewLoading === productId ? "Submitting..." : "Submit Review"}
                              </button>

                              {reviewMessages[productId] && (
                                <p className="review-message" role="status">
                                  {reviewMessages[productId]}
                                </p>
                              )}
                            </form>
                          )}


                          {productReviews.length > 0 && (
                            <div className="order-existing-reviews">
                              <strong>Customer rating: </strong>
                              {(
                                productReviews.reduce((sum, review) => sum + review.rating, 0) /
                                productReviews.length
                              ).toFixed(1)} / 5 ⭐
                              <span> ({productReviews.length} reviews)</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="order-details">
                <div>
                  <strong>Payment</strong>
                  <p>{order.paymentMethod || "COD"}</p>
                </div>
                <div>
                  <strong>Payment Status</strong>
                  <p>{order.paymentStatus || "Pending"}</p>
                </div>
                <div>
                  <strong>Total Amount</strong>
                  <p className="order-total">₹{Number(order.totalAmount || 0).toFixed(2)}</p>
                </div>
              </div>

              {order.shippingAddress && (
                <div className="order-address">
                  <strong>Delivery Address</strong>
                  <p>
                    {order.shippingAddress.fullName}, {order.shippingAddress.phone}
                    <br />
                    {order.shippingAddress.address}, {order.shippingAddress.city}
                    <br />
                    {order.shippingAddress.state} - {order.shippingAddress.pincode}
                  </p>
                </div>
              )}

              {["pending", "confirmed"].includes((order.status || "pending").toLowerCase()) && (
                <button
                  className="cancel-order-button"
                  disabled={cancellingId === order._id}
                  onClick={() => handleCancelOrder(order._id)}
                >
                  {cancellingId === order._id ? "Cancelling..." : "Cancel Order"}
                </button>
              )}

              {(order.status || "").toLowerCase() === "cancelled" && (
                <p className="cancelled-order-message">This order has been cancelled.</p>
              )}

              {["delivered", "cancelled"].includes((order.status || "").toLowerCase()) && (
                <button
                  className="delete-order-history-button"
                  disabled={deletingId === order._id}
                  onClick={() => handleDeleteHistory(order._id)}
                >
                  {deletingId === order._id ? "Deleting..." : "Delete Order History"}
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
