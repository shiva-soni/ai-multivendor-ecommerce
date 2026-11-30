
const Product = require("../models/Product");

exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, category, image, stock } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      price === undefined ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return res.status(400).json({
        message: "Valid name, description, category, price and stock are required"
      });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price,
      category: category.trim(),
      image: typeof image === "string" ? image.trim() : "",
      stock,
      seller: req.user.id
    });

    return res.status(201).json({
      message: "Product created successfully",
      product
    });
  } catch (error) {
    console.error("Create product error:", error.message);
    return res.status(500).json({
      message: "Unable to create product"
    });
  }
};

exports.getProducts = async (req, res) => {
  try {
    const { search, category, page = "1", limit = "12" } = req.query;

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 50
    ) {
      return res.status(400).json({
        message: "Invalid page or limit"
      });
    }

    const filter = {
      isActive: true,
      stock: { $gt: 0 }
    };

    if (category && typeof category === "string") {
      filter.category = new RegExp(
        "^" + category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$",
        "i"
      );
    }

    if (search && typeof search === "string" && search.trim()) {
      filter.$text = { $search: search.trim() };
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate("seller", "name")
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),
      Product.countDocuments(filter)
    ]);

    return res.status(200).json({
      products,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    console.error("Get products error:", error.message);
    return res.status(500).json({
      message: "Unable to fetch products"
    });
  }
};

exports.getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({
      seller: req.user.id,
      isActive: true
    }).sort({ createdAt: -1 });

    return res.status(200).json({ products });
  } catch (error) {
    console.error("Get seller products error:", error.message);
    return res.status(500).json({
      message: "Unable to fetch your products"
    });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const allowedFields = [
      "name",
      "description",
      "price",
      "category",
      "image",
      "stock"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Provide at least one field to update"
      });
    }

    if (
      ("name" in updates &&
        (typeof updates.name !== "string" ||
          !updates.name.trim() ||
          updates.name.length > 150)) ||
      ("description" in updates &&
        (typeof updates.description !== "string" ||
          !updates.description.trim() ||
          updates.description.length > 3000)) ||
      ("category" in updates &&
        (typeof updates.category !== "string" ||
          !updates.category.trim())) ||
      ("image" in updates && typeof updates.image !== "string") ||
      ("price" in updates &&
        (typeof updates.price !== "number" ||
          !Number.isFinite(updates.price) ||
          updates.price < 0)) ||
      ("stock" in updates &&
        (!Number.isInteger(updates.stock) || updates.stock < 0))
    ) {
      return res.status(400).json({
        message: "One or more product fields are invalid"
      });
    }

    if (typeof updates.name === "string") {
      updates.name = updates.name.trim();
    }

    if (typeof updates.description === "string") {
      updates.description = updates.description.trim();
    }

    if (typeof updates.category === "string") {
      updates.category = updates.category.trim();
    }

    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        seller: req.user.id,
        isActive: true
      },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found or you do not own it"
      });
    }

    return res.status(200).json({
      message: "Product updated successfully",
      product
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    console.error("Update product error:", error.message);
    return res.status(500).json({
      message: "Unable to update product"
    });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findOneAndUpdate(
      {
        _id: req.params.id,
        seller: req.user.id,
        isActive: true
      },
      { $set: { isActive: false } },
      { new: true }
    );

    if (!product) {
      return res.status(404).json({
        message: "Product not found or you do not own it"
      });
    }

    return res.status(200).json({
      message: "Product removed from marketplace"
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        message: "Invalid product ID"
      });
    }

    console.error("Delete product error:", error.message);
    return res.status(500).json({
      message: "Unable to delete product"
    });
  }
};
