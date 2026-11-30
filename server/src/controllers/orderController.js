
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Product = require("../models/Product");

exports.placeOrder = async (req, res) => {
  try {
    const { shippingAddress, paymentMethod = "COD" } = req.body;

    if (paymentMethod !== "COD") {
      return res.status(400).json({
        message: "Currently only Cash on Delivery is supported",
      });
    }

    const requiredFields = [
      "fullName",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    if (
      !shippingAddress ||
      requiredFields.some(
        (field) =>
          !String(shippingAddress[field] || "").trim()
      )
    ) {
      return res.status(400).json({
        message: "Complete shipping address is required",
      });
    }

    const cart = await Cart.findOne({ user: req.user.id })
      .populate("items.product");

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }

    // Validate every product before changing stock.
    const groupedItems = new Map();

    for (const item of cart.items) {
      const product = item.product;

      if (!product || !product.isActive) {
        return res.status(400).json({
          message: "A product in your cart is unavailable",
        });
      }

      if (!product.seller) {
        return res.status(400).json({
          message: `Seller missing for product: ${product.name}`,
        });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.name}`,
        });
      }

      const sellerId = product.seller.toString();

      if (!groupedItems.has(sellerId)) {
        groupedItems.set(sellerId, []);
      }

      groupedItems.get(sellerId).push({
        product,
        quantity: item.quantity,
      });
    }

    // Reserve stock conditionally to avoid selling more
    // than the available stock in concurrent requests.
    const reserved = [];

    for (const [, items] of groupedItems) {
      for (const item of items) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product._id,
            isActive: true,
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { new: true }
        );

        if (!updatedProduct) {
          for (const previous of reserved) {
            await Product.updateOne(
              { _id: previous.productId },
              { $inc: { stock: previous.quantity } }
            );
          }

          return res.status(409).json({
            message: `Stock changed for ${item.product.name}. Please refresh your cart.`,
          });
        }

        reserved.push({
          productId: updatedProduct._id,
          quantity: item.quantity,
        });
      }
    }

    try {
      const orders = [];

      for (const [sellerId, items] of groupedItems) {
        const orderItems = items.map(({ product, quantity }) => ({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity,
        }));

        const totalAmount = orderItems.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );

        const order = await Order.create({
          customer: req.user.id,
          seller: sellerId,
          items: orderItems,
          shippingAddress,
          totalAmount,
          paymentMethod: "COD",
        });

        orders.push(order);
      }

      cart.items = [];
      await cart.save();

      return res.status(201).json({
        message: "Order placed successfully",
        orders,
      });
    } catch (error) {
      // Restore reserved stock if order creation fails.
      for (const previous of reserved) {
        await Product.updateOne(
          { _id: previous.productId },
          { $inc: { stock: previous.quantity } }
        );
      }

      throw error;
    }
  } catch (error) {
    console.error("Place order error:", error);
    res.status(500).json({ message: "Could not place order" });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      customer: req.user.id,
      hiddenFromCustomer: { $ne: true },
    })
      .populate("seller", "name email")
      .populate("items.product", "name image")
      .sort({ createdAt: -1 });

    res.status(200).json({ orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSellerOrders = async (req, res) => {
  try {
    const orders = await Order.find({ seller: req.user.id })
      .populate("customer", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ orders });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const allowedStatuses = ["confirmed", "shipped", "delivered"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Status must be confirmed, shipped, or delivered",
      });
    }

    const order = await Order.findOne({
      _id: id,
      seller: req.user.id,
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found for this seller",
      });
    }

    const allowedTransitions = {
      pending: ["confirmed"],
      confirmed: ["shipped"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: [],
    };

    if (!allowedTransitions[order.status].includes(status)) {
      return res.status(400).json({
        message: `Cannot change status from ${order.status} to ${status}`,
      });
    }

    order.status = status;
    await order.save();

    res.status(200).json({
      message: "Order status updated",
      order,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


exports.cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    // Customer can cancel only their own pending/confirmed order.
    // This atomic update also prevents the same order being cancelled twice.
    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        customer: req.user.id,
        status: { $in: ["pending", "confirmed"] },
      },
      {
        $set: { status: "cancelled" },
      },
      { new: true }
    );

    if (!order) {
      const existingOrder = await Order.findOne({
        _id: id,
        customer: req.user.id,
      });

      if (!existingOrder) {
        return res.status(404).json({
          message: "Order not found",
        });
      }

      if (existingOrder.status === "cancelled") {
        return res.status(400).json({
          message: "This order is already cancelled",
        });
      }

      return res.status(400).json({
        message: "Order cannot be cancelled after it has been shipped",
      });
    }

    // Restore stock for every product in this cancelled order.
    for (const item of order.items) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } }
      );
    }

    return res.status(200).json({
      message: "Order cancelled successfully",
      order,
    });
  } catch (error) {
    console.error("Cancel order error:", error);
    return res.status(500).json({
      message: "Could not cancel order",
    });
  }
};



exports.deleteOrderHistory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid order ID" });
    }

    const order = await Order.findOneAndUpdate(
      {
        _id: id,
        customer: req.user.id,
        status: { $in: ["delivered", "cancelled"] },
        hiddenFromCustomer: { $ne: true },
      },
      {
        $set: { hiddenFromCustomer: true },
      },
      { new: true }
    );

    if (!order) {
      const existingOrder = await Order.findOne({
        _id: id,
        customer: req.user.id,
      });

      if (!existingOrder) {
        return res.status(404).json({
          message: "Order not found",
        });
      }

      if (existingOrder.hiddenFromCustomer) {
        return res.status(400).json({
          message: "Order is already removed from your history",
        });
      }

      return res.status(400).json({
        message: "Only delivered or cancelled orders can be deleted from history",
      });
    }

    if (!order) {
      return res.status(404).json({
        message: "Order not found in your order history",
      });
    }

    return res.status(200).json({
      message: "Order removed from your history successfully",
    });
  } catch (error) {
    console.error("Delete order history error:", error);
    return res.status(500).json({
      message: "Could not remove order from history",
    });
  }
};

exports.getSellerAnalytics = async (req, res) => {
  try {
    const sellerId = new mongoose.Types.ObjectId(req.user.id);

    const period = ["daily", "weekly", "monthly"].includes(
      req.query.period
    )
      ? req.query.period
      : "daily";

    const now = new Date();
    const startDate = new Date(now);

    let dateFormat;
    let numberOfPeriods;

    if (period === "daily") {
      startDate.setDate(startDate.getDate() - 6);
      dateFormat = "%Y-%m-%d";
      numberOfPeriods = 7;
    } else if (period === "weekly") {
      startDate.setDate(startDate.getDate() - 7 * 7);
      dateFormat = "%G-W%V";
      numberOfPeriods = 8;
    } else {
      startDate.setMonth(startDate.getMonth() - 5);
      startDate.setDate(1);
      dateFormat = "%Y-%m";
      numberOfPeriods = 6;
    }

    const [
      totalOrders,
      deliveredOrders,
      pendingOrders,
      cancelledOrders,
      revenueResult,
      salesResult,
      topProducts,
    ] = await Promise.all([
      Order.countDocuments({ seller: sellerId }),
      Order.countDocuments({ seller: sellerId, status: "delivered" }),
      Order.countDocuments({ seller: sellerId, status: "pending" }),
      Order.countDocuments({ seller: sellerId, status: "cancelled" }),

      Order.aggregate([
        {
          $match: {
            seller: sellerId,
            status: "delivered",
          },
        },
        {
          $group: {
            _id: null,
            revenue: { $sum: "$totalAmount" },
          },
        },
      ]),

      Order.aggregate([
        {
          $match: {
            seller: sellerId,
            status: "delivered",
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: dateFormat,
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      Order.aggregate([
        {
          $match: {
            seller: sellerId,
            status: "delivered",
          },
        },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            name: { $first: "$items.name" },
            quantitySold: { $sum: "$items.quantity" },
            revenue: {
              $sum: {
                $multiply: ["$items.price", "$items.quantity"],
              },
            },
          },
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 5 },
      ]),
    ]);

    const salesMap = new Map(
      salesResult.map((item) => [item._id, item])
    );

    const sales = [];

    for (let i = numberOfPeriods - 1; i >= 0; i--) {
      const date = new Date(now);

      if (period === "daily") {
        date.setDate(date.getDate() - i);
      } else if (period === "weekly") {
        date.setDate(date.getDate() - i * 7);
      } else {
        date.setDate(1);
        date.setMonth(date.getMonth() - i);
      }

      const key =
        period === "daily"
          ? new Intl.DateTimeFormat("en-CA", {
              timeZone: "Asia/Kolkata",
            }).format(date)
          : period === "weekly"
            ? (() => {
                const utcDate = new Date(
                  Date.UTC(
                    date.getFullYear(),
                    date.getMonth(),
                    date.getDate()
                  )
                );
                const day = utcDate.getUTCDay() || 7;
                utcDate.setUTCDate(
                  utcDate.getUTCDate() + 4 - day
                );
                const yearStart = new Date(
                  Date.UTC(utcDate.getUTCFullYear(), 0, 1)
                );
                const week = Math.ceil(
                  ((utcDate - yearStart) / 86400000 + 1) / 7
                );
                return `${utcDate.getUTCFullYear()}-W${String(
                  week
                ).padStart(2, "0")}`;
              })()
            : new Intl.DateTimeFormat("en-CA", {
                timeZone: "Asia/Kolkata",
                year: "numeric",
                month: "2-digit",
              })
                .format(date)
                .slice(0, 7);

      const result = salesMap.get(key);

      sales.push({
        label:
          period === "daily"
            ? key.slice(5)
            : key,
        revenue: result ? result.revenue : 0,
        orders: result ? result.orders : 0,
      });
    }

    return res.status(200).json({
      summary: {
        totalOrders,
        deliveredOrders,
        pendingOrders,
        cancelledOrders,
        totalRevenue: revenueResult[0]?.revenue || 0,
      },
      period,
      sales,
      topProducts,
    });
  } catch (error) {
    console.error("Seller analytics error:", error);
    return res.status(500).json({
      message: "Could not load seller analytics",
    });
  }
};