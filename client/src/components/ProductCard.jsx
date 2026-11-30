
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";

export default function ProductCard({
  product,
  onAdd,
  adding,
  token,
}) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [showReviews, setShowReviews] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  async function loadReviews() {
    try {
      const data = await apiRequest(
        `/reviews/product/${product._id}`
      );

      setReviews(data.reviews || []);
      setAverageRating(data.averageRating || 0);
      setTotalReviews(data.totalReviews || 0);
    } catch (error) {
      console.error("Reviews loading failed:", error);
    }
  }

  useEffect(() => {
    loadReviews();
  }, [product._id]);

  async function submitReview(event) {
    event.preventDefault();

    if (!token) {
      setReviewMessage("Please sign in to write a review.");
      return;
    }

    setReviewLoading(true);
    setReviewMessage("");

    try {
      const data = await apiRequest(
        "/reviews",
        {
          method: "POST",
          body: JSON.stringify({
            productId: product._id,
            rating,
            comment,
          }),
        },
        token
      );

      setReviewMessage(data.message || "Review saved successfully!");
      setComment("");
      setRating(5);

      await loadReviews();
    } catch (error) {
      setReviewMessage(error.message);
    } finally {
      setReviewLoading(false);
    }
  }

  return (
    <article className="product-card">
      <div className="product-image">
        {product.image ? (
          <img src={product.image} alt={product.name} loading="lazy" />
        ) : (
          <span>🛍️</span>
        )}

        <span className="product-tag">{product.category}</span>
      </div>

      <div className="product-info">
        <p className="product-category">{product.category}</p>
        <h3>{product.name}</h3>

        <p className="product-description">
          {product.description || "A great find, picked for you."}
        </p>

        <button
          type="button"
          className="product-rating"
          onClick={() => setShowReviews(!showReviews)}
        >
          <span>★</span>
          {averageRating > 0 ? averageRating.toFixed(1) : "No rating"}
          <span className="rating-count">
            ({totalReviews} reviews) · {showReviews ? "Hide reviews" : "View reviews"}
          </span>
        </button>

        <div className="product-bottom">
          <strong>
            ₹{Number(product.price).toLocaleString("en-IN")}
          </strong>

          <button
            className="add-button"
            onClick={() => onAdd(product)}
            disabled={adding || product.stock < 1}
          >
            {product.stock < 1
              ? "Sold Out"
              : adding
                ? "Adding..."
                : "+ Add"}
          </button>
        </div>

        {showReviews && (
          <div className="product-reviews">
            <h4>Customer Reviews</h4>

            {reviews.length === 0 ? (
              <p>No reviews yet. Be the first to review!</p>
            ) : (
              reviews.map((review) => (
                <div className="review-item" key={review._id}>
                  <strong>
                    {review.customer?.name || "Customer"}
                  </strong>

                  <div className="review-stars">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </div>

                  <p>{review.comment}</p>
                </div>
              ))
            )}

            {token && (
              <form
                className="review-form"
                onSubmit={submitReview}
              >
                <h4>Write a Review</h4>

                <label>Your Rating</label>

                <div className="rating-selector">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRating(star)}
                      className={
                        star <= rating ? "star-active" : ""
                      }
                      aria-label={`${star} star rating`}
                    >
                      ★
                    </button>
                  ))}
                </div>

                <textarea
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Share your experience..."
                  maxLength={1000}
                  required
                />

                <button
                  type="submit"
                  className="review-submit-button"
                  disabled={reviewLoading}
                >
                  {reviewLoading ? "Saving..." : "Submit Review"}
                </button>

                {reviewMessage && (
                  <p className="review-message" role="status">
                    {reviewMessage}
                  </p>
                )}
              </form>
            )}

            {!token && (
              <p>Sign in to write a review.</p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
