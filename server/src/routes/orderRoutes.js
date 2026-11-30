
const express = require("express");
const router = express.Router();

const {
  placeOrder,
  getMyOrders,
  getSellerOrders,
  getSellerAnalytics,
  updateOrderStatus,
  cancelOrder,
  deleteOrderHistory,
} = require("../controllers/orderController");;

const { protect, authorize } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", authorize("customer"), placeOrder);
router.get("/my", authorize("customer"), getMyOrders);
router.patch(
  "/:id/cancel",
  authorize("customer"),
  cancelOrder
);
router.delete(
  "/:id/history",
  authorize("customer"),
  deleteOrderHistory
);
router.get(
  "/seller/analytics",
  authorize("seller"),
  getSellerAnalytics
);

router.get("/seller", authorize("seller"), getSellerOrders);
router.get("/seller", authorize("seller"), getSellerOrders);

router.patch(
  "/:id/status",
  authorize("seller"),
  updateOrderStatus
);

module.exports = router;
