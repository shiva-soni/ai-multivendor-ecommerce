
const express = require("express");
const router = express.Router();

const {
  addReview,
  getProductReviews,
  getMyProductReview,
  getSellerReviews,
} = require("../controllers/reviewController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Public route: anyone can read product reviews.
router.get("/product/:productId", getProductReviews);

// Customer routes.
router.post("/", protect, authorize("customer"), addReview);

router.get("/product/:productId/mine",protect,authorize("customer"),getMyProductReview);

// Seller route.
router.get("/seller", protect, authorize("seller"), getSellerReviews);

module.exports = router;
