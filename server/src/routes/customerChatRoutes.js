
const express = require("express");

const {
  customerChat
} = require("../controllers/customerChatController");

const {
  protect,
  authorize
} = require("../middleware/authMiddleware");

const router = express.Router();

// Only authenticated customers can use this chatbot.
router.post(
  "/",
  protect,
  authorize("customer"),
  customerChat
);

module.exports = router;
