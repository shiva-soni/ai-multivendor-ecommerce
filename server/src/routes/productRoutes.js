
const express = require("express");

const {
  createProduct,
  getProducts,
  getMyProducts,
  updateProduct,
  deleteProduct
} = require("../controllers/productController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public routes
router.get("/", getProducts);

// Seller-only routes
router.get(
  "/mine",
  protect,
  authorize("seller"),
  getMyProducts
);

router.post(
  "/",
  protect,
  authorize("seller"),
  createProduct
);

router.patch(
  "/:id",
  protect,
  authorize("seller"),
  updateProduct
);

router.delete(
  "/:id",
  protect,
  authorize("seller"),
  deleteProduct
);

module.exports = router;
