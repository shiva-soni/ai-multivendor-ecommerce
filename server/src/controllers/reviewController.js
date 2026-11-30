
const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");

// Customer adds or updates a review.

exports.addReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Valid product ID is required." });
    }

    if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5." });
    }

    if (!comment || !comment.trim() || comment.trim().length > 1000) {
      return res.status(400).json({
        message: "Review comment is required and must be under 1000 characters.",
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true,
    });

    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    // Check whether this customer has already reviewed this product
    const existingReview = await Review.findOne({
      product: productId,
      customer: req.user.id,
    });

    if (existingReview) {
      return res.status(409).json({
        message: "You have already submitted a review for this product.",
      });
    }

    // Only customers who received this product can review it
    const deliveredOrder = await Order.findOne({
      customer: req.user.id,
      status: "delivered",
      "items.product": productId,
    });

    if (!deliveredOrder) {
      return res.status(403).json({
        message: "You can review this product only after it is delivered.",
      });
    }

    const review = await Review.create({
      product: productId,
      customer: req.user.id,
      rating: Number(rating),
      comment: comment.trim(),
    });

    const populatedReview = await Review.findById(review._id).populate(
      "customer",
      "name"
    );

    return res.status(201).json({
      message: "Review submitted successfully!",
      review: populatedReview,
    });
  } catch (error) {
    // Handles two simultaneous submissions for the same product
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already submitted a review for this product.",
      });
    }

    console.error("Add review error:", error);
    return res.status(500).json({ message: "Could not submit review." });
  }
};


// Public: get reviews for one product.
exports.getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const reviews = await Review.find({ product: productId })
      .populate("customer", "name")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;
    const averageRating = totalReviews
      ? reviews.reduce((sum, review) => sum + review.rating, 0) /
        totalReviews
      : 0;

    return res.status(200).json({
      reviews,
      totalReviews,
      averageRating: Number(averageRating.toFixed(1)),
    });
  } catch (error) {
    console.error("Get product reviews error:", error);
    return res.status(500).json({
      message: "Could not load reviews",
    });
  }
};

// Seller: see reviews only for their own products.
exports.getSellerReviews = async (req, res) => {
  try {
    const sellerProducts = await Product.find({
      seller: req.user.id,
    }).select("_id");

    const productIds = sellerProducts.map((product) => product._id);

    const reviews = await Review.find({
      product: { $in: productIds },
    })
      .populate("product", "name image")
      .populate("customer", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      totalReviews: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("Get seller reviews error:", error);
    return res.status(500).json({
      message: "Could not load seller reviews",
    });
  }
};


exports.getMyProductReview = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const review = await Review.findOne({
      product: productId,
      customer: req.user.id,
    });

    return res.json({ review });
  } catch (error) {
    console.error("Get my review error:", error);
    return res.status(500).json({ message: "Could not load your review." });
  }
};
