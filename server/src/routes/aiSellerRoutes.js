const express = require("express");
const router = express.Router();

const { askSellerAssistant } = require("../controllers/aiSellerController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.post(
  "/",
  protect,
  authorize("seller"),
  askSellerAssistant
);

module.exports = router;