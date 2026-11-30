
const mongoose = require("mongoose");
const User = require("../models/User");
const Product = require("../models/Product");

// Get all customers and sellers
exports.getUsers = async (req, res) => {
  try {
    const { role } = req.query;

    const filter = {
      role: { $in: ["customer", "seller"] }
    };

    if (role === "customer" || role === "seller") {
      filter.role = role;
    }

    const users = await User.find(filter)
      .select("name email role isActive createdAt")
      .sort({ createdAt: -1 });

    res.json({ users });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch users"
    });
  }
};

// Block or unblock customer/seller
exports.updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid user ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false"
      });
    }

    const user = await User.findOneAndUpdate(
      {
        _id: id,
        role: { $in: ["customer", "seller"] }
      },
      { $set: { isActive } },
      { new: true, runValidators: true }
    ).select("name email role isActive");

    if (!user) {
      return res.status(404).json({
        message: "Customer or seller not found"
      });
    }

    res.json({
      message: isActive
        ? "Account unblocked successfully"
        : "Account blocked successfully",
      user
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update user status"
    });
  }
};

// Get all products, including inactive products
exports.getAllProducts = async (req, res) => {
  try {
    const products = await Product.find()
      .populate("seller", "name email")
      .sort({ createdAt: -1 });

    res.json({ products });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch products"
    });
  }
};

// Deactivate or reactivate a product
exports.updateProductStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false"
      });
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $set: { isActive } },
      { new: true, runValidators: true }
    ).populate("seller", "name email");

    if (!product) {
      return res.status(404).json({
        message: "Product not found"
      });
    }

    res.json({
      message: isActive
        ? "Product activated successfully"
        : "Product deactivated successfully",
      product
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update product status"
    });
  }
};
