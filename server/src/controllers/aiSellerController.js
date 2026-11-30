const { GoogleGenAI } = require("@google/genai");
const Product = require("../models/Product");
const Order = require("../models/Order");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

exports.askSellerAssistant = async (req, res) => {
  try {
    const { message, action = "chat", productId } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        message: "Gemini API key is missing in server .env",
      });
    }

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "Please enter your question.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        message: "Message must be under 2000 characters.",
      });
    }

    const products = await Product.find({
      seller: req.user.id,
    })
      .select("name description price category stock")
      .limit(100)
      .lean();

    const orders = await Order.find({
      seller: req.user.id,
    })
      .select("status totalAmount items createdAt")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const lowStockProducts = products.filter(
      (product) => Number(product.stock || 0) <= 5
    );

    const deliveredOrders = orders.filter(
      (order) => order.status === "delivered"
    );

    const deliveredRevenue = deliveredOrders.reduce(
      (total, order) => total + Number(order.totalAmount || 0),
      0
    );

    let selectedProduct = null;

    if (productId) {
      selectedProduct = products.find(
        (product) => String(product._id) === String(productId)
      );

      if (!selectedProduct) {
        return res.status(404).json({
          message: "Product not found in your store.",
        });
      }
    }

    const storeContext = {
      totalProducts: products.length,
      products,
      lowStockProducts,
      recentOrders: orders.slice(0, 20),
      deliveredOrders: deliveredOrders.length,
      deliveredRevenue,
      selectedProduct,
    };

    const prompt = `
You are ShopSmart AI, an intelligent e-commerce seller assistant.

Help sellers with:
1. Product title suggestions.
2. Professional product descriptions.
3. Stock and restocking advice.
4. Sales improvement suggestions.
5. General business questions.

Rules:
- Give practical and beginner-friendly answers.
- Use the actual seller data provided below.
- Never invent stock, orders or revenue.
- Clearly mention when data is insufficient.
- Do not claim that you changed any product or order.
- Give suggestions only.
- Reply in the same language as the seller.
- Use headings and bullet points when useful.

REQUEST TYPE:
${action}

SELLER STORE DATA:
${JSON.stringify(storeContext, null, 2)}

SELLER QUESTION:
${message.trim()}
`;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
      contents: prompt,
    });

    const answer = response.text;

    return res.json({
      answer: answer || "AI could not generate a response. Please try again.",
    });

  } catch (error) {
    console.error(
      "Gemini Seller Assistant error:",
      error.message
    );

    return res.status(500).json({
      message:
        error.message || "Gemini AI could not process your request.",
    });
  }
};