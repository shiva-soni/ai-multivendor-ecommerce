
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import SellerOrders from "./SellerOrders";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  image: "",
  stock: "",
};

const menuItems = [
  { id: "dashboard", icon: "▦", label: "Dashboard" },
  { id: "products", icon: "▣", label: "My Products" },
  { id: "orders", icon: "▤", label: "Customer Orders" },
  { id: "low-stock", icon: "⚠", label: "Low Stock Alerts" },
  { id: "analytics", icon: "▥", label: "Sales Analytics" },
  { id: "ai-assistant", icon: "🤖", label: "AI Assistant" },
];

export default function SellerDashboard({
  token,
  initialSection = "dashboard",
}) {
  const [activeSection, setActiveSection] = useState(initialSection);

  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");

  const [loading, setLoading] = useState(true);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [analytics, setAnalytics] = useState(null);
  const [analyticsPeriod, setAnalyticsPeriod] = useState("daily");
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState("");
  const [aiMessage, setAiMessage] = useState("");

  const [aiAction, setAiAction] = useState("chat");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  async function loadProducts() {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/products/mine", {}, token);

      setProducts(
        Array.isArray(data) ? data : data.products || data.data || []
      );
    } catch (err) {
      setError(err.message || "Products load nahi ho sake.");
    } finally {
      setLoading(false);
    }
  }

  async function loadOrders() {
    try {
      setOrdersLoading(true);

      const data = await apiRequest("/orders/seller", {}, token);
      setOrders(data.orders || []);
    } catch (err) {
      console.error("Seller orders load error:", err);
    } finally {
      setOrdersLoading(false);
    }
  }
  async function loadAnalytics(period = analyticsPeriod) {
    try {
      setAnalyticsLoading(true);
      setAnalyticsError("");

      const data = await apiRequest(
        `/orders/seller/analytics?period=${period}`,
        {},
        token
      );

      setAnalytics(data);
    } catch (err) {
      setAnalyticsError(
        err.message || "Analytics load nahi ho saka."
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      loadProducts();
      loadOrders();
    }
  }, [token]);

  function updateField(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  function startEdit(product) {
    setEditingId(product._id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      price: String(product.price ?? ""),
      category: product.category || "",
      image: product.image || "",
      stock: String(product.stock ?? ""),
    });

    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId("");
    setForm(emptyForm);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      image: form.image.trim(),
      stock: Number(form.stock),
    };

    try {
      const path = editingId
        ? `/products/${editingId}`
        : "/products";

      await apiRequest(
        path,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
        token
      );

      setNotice(
        editingId
          ? "Product updated successfully."
          : "Product added successfully."
      );

      setForm(emptyForm);
      setEditingId("");

      await loadProducts();
    } catch (err) {
      setError(err.message || "Product save nahi ho saka.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setNotice("");

      await apiRequest(
        `/products/${product._id}`,
        { method: "DELETE" },
        token
      );

      setNotice("Product deleted successfully.");
      await loadProducts();
    } catch (err) {
      setError(err.message || "Product delete nahi ho saka.");
    }
  }

  async function handleAskAI(event) {
    event.preventDefault();

    if (!aiMessage.trim()) {
      setAiError("Please enter your question.");
      return;
    }

    try {
      setAiLoading(true);
      setAiError("");
      setAiAnswer("");

      const data = await apiRequest(
        "/ai/seller-assistant",
        {
          method: "POST",
          body: JSON.stringify({
            message: aiMessage.trim(),
            action: aiAction,
          }),
        },
        token
      );

      setAiAnswer(data.answer || "AI could not generate an answer.");
    } catch (err) {
      setAiError(err.message || "AI Assistant se response nahi mila.");
    } finally {
      setAiLoading(false);
    }
  }

  const totalStock = products.reduce(
    (sum, product) => sum + Number(product.stock || 0),
    0
  );

  const lowStockProducts = products.filter(
    (product) => Number(product.stock || 0) <= 5
  );

  const pendingOrders = orders.filter(
    (order) => (order.status || "").toLowerCase() === "pending"
  );

  const deliveredOrders = orders.filter(
    (order) => (order.status || "").toLowerCase() === "delivered"
  );

  const deliveredRevenue = deliveredOrders.reduce(
    (sum, order) => sum + Number(order.totalAmount || 0),
    0
  );

  function renderDashboard() {
    return (
      <>
        <div className="seller-content-heading">
          <div>
            <p className="eyebrow">STORE OVERVIEW</p>
            <h1>Dashboard Overview</h1>
            <p>Welcome to your ShopSmart AI seller workspace.</p>
          </div>
          <span className="seller-mark">✦ Seller</span>
        </div>

        <section className="seller-stats">
          <article className="seller-stat">
            <span>Total Products</span>
            <strong>{loading ? "..." : products.length}</strong>
          </article>

          <article className="seller-stat">
            <span>Total Stock</span>
            <strong>{loading ? "..." : totalStock}</strong>
          </article>

          <article className="seller-stat">
            <span>Total Orders</span>
            <strong>{ordersLoading ? "..." : orders.length}</strong>
          </article>

          <article className="seller-stat">
            <span>Pending Orders</span>
            <strong>{ordersLoading ? "..." : pendingOrders.length}</strong>
          </article>

          <article className="seller-stat">
            <span>Delivered Orders</span>
            <strong>{ordersLoading ? "..." : deliveredOrders.length}</strong>
          </article>

          <article className="seller-stat">
            <span>Delivered Revenue</span>
            <strong>
              {ordersLoading
                ? "..."
                : `₹${deliveredRevenue.toLocaleString("en-IN")}`}
            </strong>
          </article>
        </section>

        <section className="seller-overview-grid">
          <article className="seller-overview-card">
            <div className="seller-section-title">
              <div>
                <p className="eyebrow">INVENTORY</p>
                <h2>Low Stock Products</h2>
              </div>
              <span className="seller-alert-count">
                {lowStockProducts.length}
              </span>
            </div>

            {loading ? (
              <p>Loading inventory...</p>
            ) : lowStockProducts.length === 0 ? (
              <p className="seller-muted">
                All products have sufficient stock.
              </p>
            ) : (
              lowStockProducts.slice(0, 5).map((product) => (
                <div className="seller-mini-row" key={product._id}>
                  <span>{product.name}</span>
                  <strong className="seller-low-stock">
                    {Number(product.stock || 0) === 0
                      ? "Out of stock"
                      : `${product.stock} left`}
                  </strong>
                </div>
              ))
            )}

            <button
              className="secondary-button"
              onClick={() => setActiveSection("low-stock")}
            >
              View All Alerts
            </button>
          </article>

          <article className="seller-overview-card">
            <p className="eyebrow">QUICK ACTION</p>
            <h2>Manage Your Store</h2>
            <p className="seller-muted">
              Add new products or check customer orders from your seller menu.
            </p>

            <button
              className="primary-button"
              onClick={() => {
                setActiveSection("products");
                setEditingId("");
                setForm(emptyForm);
              }}
            >
              ＋ Add New Product
            </button>

            <button
              className="secondary-button seller-quick-button"
              onClick={() => setActiveSection("orders")}
            >
              View Customer Orders
            </button>
          </article>
        </section>
      </>
    );
  }

  function renderProducts() {
    return (
      <>
        <div className="seller-content-heading">
          <div>
            <p className="eyebrow">INVENTORY MANAGEMENT</p>
            <h1>My Products</h1>
            <p>Add, edit and manage products in your store.</p>
          </div>
        </div>

        <section className="seller-form-card">
          <div className="seller-section-title">
            <div>
              <p className="eyebrow">
                {editingId ? "EDIT LISTING" : "YOUR CATALOGUE"}
              </p>
              <h2>{editingId ? "Update Product" : "Add a New Product"}</h2>
            </div>

            {editingId && (
              <button className="secondary-button" onClick={cancelEdit}>
                Cancel Edit
              </button>
            )}
          </div>

          <form className="seller-form" onSubmit={handleSubmit}>
            <label>
              Product Name
              <input
                name="name"
                value={form.name}
                onChange={updateField}
                placeholder="e.g. Wireless Headphones"
                required
              />
            </label>

            <label>
              Category
              <input
                name="category"
                value={form.category}
                onChange={updateField}
                placeholder="e.g. Electronics"
                required
              />
            </label>

            <label>
              Price (₹)
              <input
                name="price"
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={updateField}
                required
              />
            </label>

            <label>
              Stock Quantity
              <input
                name="stock"
                type="number"
                min="0"
                step="1"
                value={form.stock}
                onChange={updateField}
                required
              />
            </label>

            <label className="seller-full-width">
              Image URL (optional)
              <input
                name="image"
                type="url"
                value={form.image}
                onChange={updateField}
                placeholder="https://example.com/product.jpg"
              />
            </label>

            <label className="seller-full-width">
              Description
              <textarea
                name="description"
                value={form.description}
                onChange={updateField}
                placeholder="Describe your product..."
                rows="3"
                required
              />
            </label>

            {error && (
              <p className="form-error seller-full-width">{error}</p>
            )}

            {notice && (
              <p className="form-success seller-full-width">{notice}</p>
            )}

            <button
              className="primary-button seller-full-width"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Save Changes"
                  : "＋ Add Product"}
            </button>
          </form>
        </section>

        <section className="seller-list-section">
          <div className="seller-section-title">
            <div>
              <p className="eyebrow">INVENTORY</p>
              <h2>Your Products</h2>
            </div>

            <button className="secondary-button" onClick={loadProducts}>
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <p>Loading your products...</p>
          ) : products.length === 0 ? (
            <div className="seller-empty">
              <span>📦</span>
              <h3>Your store is ready for its first product</h3>
              <p>Add a product using the form above.</p>
            </div>
          ) : (
            <div className="seller-product-list">
              {products.map((product) => (
                <article className="seller-product-row" key={product._id}>
                  <div className="seller-product-thumb">
                    {product.image ? (
                      <img src={product.image} alt={product.name} />
                    ) : (
                      "🛍️"
                    )}
                  </div>

                  <div className="seller-product-details">
                    <h3>{product.name}</h3>
                    <p>
                      {product.category} · Stock: {product.stock}
                    </p>
                    <strong>
                      ₹{Number(product.price).toLocaleString("en-IN")}
                    </strong>
                  </div>

                  <div className="seller-row-actions">
                    <button
                      className="secondary-button"
                      onClick={() => startEdit(product)}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-button"
                      onClick={() => handleDelete(product)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </>
    );
  }

  function renderLowStock() {
    return (
      <>
        <div className="seller-content-heading">
          <div>
            <p className="eyebrow">INVENTORY ALERTS</p>
            <h1>Low Stock Alerts</h1>
            <p>Products with 5 or fewer units are listed here.</p>
          </div>

          <button className="secondary-button" onClick={loadProducts}>
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading inventory...</p>
        ) : lowStockProducts.length === 0 ? (
          <div className="seller-empty">
            <span>✓</span>
            <h3>No low-stock alerts</h3>
            <p>All your products have more than 5 units in stock.</p>
          </div>
        ) : (
          <div className="seller-product-list">
            {lowStockProducts.map((product) => (
              <article className="seller-product-row" key={product._id}>
                <div className="seller-product-thumb">
                  {product.image ? (
                    <img src={product.image} alt={product.name} />
                  ) : (
                    "🛍️"
                  )}
                </div>

                <div className="seller-product-details">
                  <h3>{product.name}</h3>
                  <p>{product.category}</p>
                  <strong>₹{Number(product.price).toLocaleString("en-IN")}</strong>
                </div>

                <div className="seller-stock-warning">
                  {Number(product.stock || 0) === 0
                    ? "Out of stock"
                    : `${product.stock} units left`}
                </div>

                <button
                  className="secondary-button"
                  onClick={() => {
                    setActiveSection("products");
                    startEdit(product);
                  }}
                >
                  Update Stock
                </button>
              </article>
            ))}
          </div>
        )}
      </>
    );
  }

  function renderAnalytics() {
    const summary = analytics?.summary;
    const sales = analytics?.sales || [];
    const topProducts = analytics?.topProducts || [];

    const maxRevenue = Math.max(
      ...sales.map((item) => Number(item.revenue || 0)),
      1
    );

    return (
      <>
        <div className="seller-content-heading">
          <div>
            <p className="eyebrow">STORE PERFORMANCE</p>
            <h1>Sales Analytics</h1>
            <p>Track your delivered sales and store performance.</p>
          </div>

          <button
            className="secondary-button"
            onClick={() => loadAnalytics()}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="analytics-periods">
          {["daily", "weekly", "monthly"].map((period) => (
            <button
              key={period}
              className={
                analyticsPeriod === period ? "active" : ""
              }
              onClick={() => {
                setAnalyticsPeriod(period);
                loadAnalytics(period);
              }}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>

        {analyticsError && (
          <p className="form-error">{analyticsError}</p>
        )}

        {analyticsLoading ? (
          <p>Loading sales analytics...</p>
        ) : summary ? (
          <>
            <section className="seller-stats">
              <article className="seller-stat">
                <span>Total Orders</span>
                <strong>{summary.totalOrders}</strong>
              </article>

              <article className="seller-stat">
                <span>Delivered Orders</span>
                <strong>{summary.deliveredOrders}</strong>
              </article>

              <article className="seller-stat">
                <span>Pending Orders</span>
                <strong>{summary.pendingOrders}</strong>
              </article>

              <article className="seller-stat">
                <span>Cancelled Orders</span>
                <strong>{summary.cancelledOrders}</strong>
              </article>

              <article className="seller-stat">
                <span>Total Delivered Revenue</span>
                <strong>
                  ₹{Number(summary.totalRevenue).toLocaleString("en-IN")}
                </strong>
              </article>
            </section>

            <section className="seller-overview-card analytics-chart-card">
              <div className="seller-section-title">
                <div>
                  <p className="eyebrow">REVENUE REPORT</p>
                  <h2>
                    {analyticsPeriod.charAt(0).toUpperCase() +
                      analyticsPeriod.slice(1)}{" "}
                    Sales
                  </h2>
                </div>
              </div>

              {sales.length === 0 ? (
                <p className="seller-muted">
                  No sales data available for this period.
                </p>
              ) : (

                <div className="analytics-chart">
                  {sales.map((item, index) => {
                    const revenue = Number(item.revenue || 0);
                    const barHeight = revenue > 0
                      ? Math.max((revenue / maxRevenue) * 100, 4)
                      : 0;

                    return (
                      <div className="analytics-bar-column" key={index}>
                        <div className="analytics-revenue-label">
                          ₹{revenue.toLocaleString("en-IN")}
                        </div>

                        <div className="analytics-bar-track">
                          <div
                            className="analytics-bar"
                            style={{
                              height: `${barHeight}%`,
                            }}
                            title={`Revenue: ₹${revenue.toLocaleString("en-IN")} | Orders: ${item.orders}`}
                          />
                        </div>

                        <span className="analytics-date-label">
                          {item.label}
                        </span>

                        <small className="analytics-order-label">
                          {item.orders} orders
                        </small>
                      </div>
                    );
                  })}
                </div>

              )}
            </section>

            <section className="seller-overview-card analytics-products-card">
              <div className="seller-section-title">
                <div>
                  <p className="eyebrow">PRODUCT PERFORMANCE</p>
                  <h2>Best-Selling Products</h2>
                </div>
              </div>

              {topProducts.length === 0 ? (
                <p className="seller-muted">
                  No delivered product sales available yet.
                </p>
              ) : (
                <div className="analytics-product-list">
                  {topProducts.map((product) => (
                    <article
                      className="analytics-product-row"
                      key={product._id}
                    >
                      <div>
                        <strong>{product.name}</strong>
                        <p>
                          {product.quantitySold} units sold
                        </p>
                      </div>

                      <strong>
                        ₹{Number(product.revenue).toLocaleString("en-IN")}
                      </strong>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <p className="seller-muted">
            Select a period to load your sales analytics.
          </p>
        )}
      </>
    );
  }

  function renderAIAssistant() {
    return (
      <>
        <div className="seller-content-heading">
          <div>
            <p className="eyebrow">YOUR SMART BUSINESS PARTNER</p>
            <h1>AI Seller Assistant 🤖</h1>
            <p>
              Get intelligent suggestions to improve your online store.
            </p>
          </div>
        </div>

        <section className="seller-form-card">
          <div className="seller-section-title">
            <div>
              <p className="eyebrow">ASK SHOPSMART AI</p>
              <h2>How can I help your business?</h2>
            </div>
          </div>

          <form className="seller-form" onSubmit={handleAskAI}>
            <label className="seller-full-width">
              Select what you need help with

              <select
                value={aiAction}
                onChange={(event) => setAiAction(event.target.value)}
              >
                <option value="chat">Ask a Business Question</option>
                <option value="title">Product Title Suggestions</option>
                <option value="description">Product Description Generator</option>
                <option value="stock">Stock Restocking Advice</option>
                <option value="sales">Sales Improvement Tips</option>
              </select>
            </label>

            <label className="seller-full-width">
              Your Question

              <textarea
                rows="5"
                value={aiMessage}
                onChange={(event) => setAiMessage(event.target.value)}
                placeholder="Example: How can I increase sales of my products?"
                maxLength={2000}
                required
              />
            </label>

            {aiError && (
              <p className="form-error seller-full-width">
                {aiError}
              </p>
            )}

            <button
              type="submit"
              className="primary-button seller-full-width"
              disabled={aiLoading}
            >
              {aiLoading ? "AI is thinking..." : "🤖 Ask AI Assistant"}
            </button>
          </form>
        </section>

        {aiAnswer && (
          <section className="seller-overview-card ai-answer-card">
            <p className="eyebrow">AI GENERATED RESPONSE</p>
            <h2>✦ ShopSmart AI Says</h2>

            <div className="ai-answer-text">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {aiAnswer}
              </ReactMarkdown>
            </div>

            <button
              className="secondary-button"
              onClick={() => {
                setAiAnswer("");
                setAiMessage("");
                setAiError("");
              }}
            >
              Ask Another Question
            </button>
          </section>
        )}
      </>
    );
  }

  return (
    <main className="seller-workspace">
      <aside className="seller-sidebar">
        <div className="seller-sidebar-brand">
          <span className="seller-brand-icon">✦</span>
          <div>
            <strong>ShopSmart AI</strong>
            <small>Seller Panel</small>
          </div>
        </div>

        <p className="seller-menu-label">MAIN MENU</p>

        <nav className="seller-side-menu">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`seller-menu-item ${activeSection === item.id ? "active" : ""
                }`}
              onClick={() => {
                setActiveSection(item.id);
                setError("");
                setNotice("");

                if (item.id === "analytics") {
                  loadAnalytics();
                }
              }}
            >
              <span className="seller-menu-icon">{item.icon}</span>
              <span>{item.label}</span>

              {item.id === "low-stock" && lowStockProducts.length > 0 && (
                <span className="seller-menu-badge">
                  {lowStockProducts.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="seller-sidebar-footer">
          <span className="seller-online-dot" />
          Store workspace active
        </div>
      </aside>

      <section className="seller-main-content">
        {activeSection === "dashboard" && renderDashboard()}
        {activeSection === "products" && renderProducts()}
        {activeSection === "orders" && <SellerOrders token={token} />}
        {activeSection === "low-stock" && renderLowStock()}
        {activeSection === "analytics" && renderAnalytics()}
        {activeSection === "ai-assistant" && renderAIAssistant()}
      </section>
    </main>
  );
}
