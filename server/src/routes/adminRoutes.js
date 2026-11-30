
const express = require("express");

const {
  getUsers,
  updateUserStatus,
  getAllProducts,
  updateProductStatus
} = require("../controllers/adminController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// All admin routes require admin login
router.use(protect, authorize("admin"));

// Users management
router.get("/users", getUsers);
router.patch("/users/:id/status", updateUserStatus);

// Products management
router.get("/products", getAllProducts);
router.patch("/products/:id/status", updateProductStatus);

module.exports = router;
