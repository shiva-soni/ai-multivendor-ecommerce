
import { useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import "./AdminDashboard.css";

export default function AdminDashboard({ token }) {
  const [activeSection, setActiveSection] = useState("overview");
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadAdminData() {
    try {
      setLoading(true);
      setError("");

      const [usersData, productsData] = await Promise.all([
        apiRequest("/admin/users", {}, token),
        apiRequest("/admin/products", {}, token),
      ]);

      setUsers(usersData.users || []);
      setProducts(productsData.products || []);
    } catch (err) {
      setError(err.message || "Admin data load nahi ho saka.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, [token]);

  async function toggleUserStatus(user) {
    const nextStatus = !user.isActive;

    setBusyId(user._id);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest(
        `/admin/users/${user._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isActive: nextStatus,
          }),
        },
        token
      );

      setUsers((previous) =>
        previous.map((item) =>
          item._id === user._id
            ? { ...item, ...(data.user || {}), isActive: nextStatus }
            : item
        )
      );

      setNotice(
        data.message || "Account status updated successfully."
      );
    } catch (err) {
      setError(err.message || "Account status update nahi hua.");
    } finally {
      setBusyId("");
    }
  }

  async function toggleProductStatus(product) {
    const nextStatus = !product.isActive;

    setBusyId(product._id);
    setError("");
    setNotice("");

    try {
      const data = await apiRequest(
        `/admin/products/${product._id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            isActive: nextStatus,
          }),
        },
        token
      );

      setProducts((previous) =>
        previous.map((item) =>
          item._id === product._id
            ? { ...item, ...(data.product || {}), isActive: nextStatus }
            : item
        )
      );

      setNotice(
        data.message || "Product status updated successfully."
      );
    } catch (err) {
      setError(err.message || "Product status update nahi hua.");
    } finally {
      setBusyId("");
    }
  }

  const customers = users.filter(
    (user) => user.role === "customer"
  );

  const sellers = users.filter(
    (user) => user.role === "seller"
  );

  const activeProducts = products.filter(
    (product) => product.isActive
  );

  const blockedUsers = users.filter(
    (user) => !user.isActive
  );

  function renderUsers(role) {
    const list = role === "customer" ? customers : sellers;
    const heading = role === "customer" ? "Customers" : "Sellers";

    return (
      <>
        <div className="admin-heading">
          <div>
            <p className="eyebrow">ACCOUNT MANAGEMENT</p>
            <h1>{heading} Management</h1>
            <p>View and manage registered {heading.toLowerCase()}.</p>
          </div>

          <button
            className="admin-refresh-button"
            onClick={loadAdminData}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="admin-table-card">
          <div className="admin-table-title">
            <h2>All {heading}</h2>
            <span>{list.length} accounts</span>
          </div>

          {loading ? (
            <p className="admin-empty">Loading accounts...</p>
          ) : list.length === 0 ? (
            <p className="admin-empty">No {heading.toLowerCase()} found.</p>
          ) : (
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {list.map((user) => (
                    <tr key={user._id}>
                      <td>
                        <strong>{user.name}</strong>
                      </td>

                      <td>{user.email}</td>

                      <td>
                        <span
                          className={`admin-status ${
                            user.isActive ? "active" : "blocked"
                          }`}
                        >
                          {user.isActive ? "Active" : "Blocked"}
                        </span>
                      </td>

                      <td>
                        <button
                          className={
                            user.isActive
                              ? "admin-action-button block"
                              : "admin-action-button activate"
                          }
                          onClick={() => toggleUserStatus(user)}
                          disabled={busyId === user._id}
                        >
                          {busyId === user._id
                            ? "Please wait..."
                            : user.isActive
                              ? "Block"
                              : "Unblock"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  }

  function renderProducts() {
    return (
      <>
        <div className="admin-heading">
          <div>
            <p className="eyebrow">CATALOGUE MANAGEMENT</p>
            <h1>Products Management</h1>
            <p>Manage all products listed by sellers.</p>
          </div>

          <button
            className="admin-refresh-button"
            onClick={loadAdminData}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        <div className="admin-table-card">
          <div className="admin-table-title">
            <h2>All Products</h2>
            <span>{products.length} products</span>
          </div>

          {loading ? (
            <p className="admin-empty">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="admin-empty">No products found.</p>
          ) : (
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Seller</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product._id}>
                      <td>
                        <div className="admin-product-cell">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                            />
                          ) : (
                            <span className="admin-product-placeholder">
                              🛍️
                            </span>
                          )}

                          <div>
                            <strong>{product.name}</strong>
                            <small>{product.category}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {product.seller?.name || "Unknown seller"}
                        <small className="admin-email">
                          {product.seller?.email || ""}
                        </small>
                      </td>

                      <td>
                        ₹{Number(product.price || 0).toLocaleString("en-IN")}
                      </td>

                      <td>{product.stock}</td>

                      <td>
                        <span
                          className={`admin-status ${
                            product.isActive ? "active" : "blocked"
                          }`}
                        >
                          {product.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <button
                          className={
                            product.isActive
                              ? "admin-action-button block"
                              : "admin-action-button activate"
                          }
                          onClick={() => toggleProductStatus(product)}
                          disabled={busyId === product._id}
                        >
                          {busyId === product._id
                            ? "Please wait..."
                            : product.isActive
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </>
    );
  }

  function renderOverview() {
    return (
      <>
        <div className="admin-heading">
          <div>
            <p className="eyebrow">ADMIN CONTROL CENTER</p>
            <h1>Dashboard Overview</h1>
            <p>Welcome to your ShopSmart AI administration panel.</p>
          </div>

          <button
            className="admin-refresh-button"
            onClick={loadAdminData}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </div>

        <section className="admin-stats">
          <article className="admin-stat-card">
            <span>Total Customers</span>
            <strong>{loading ? "..." : customers.length}</strong>
            <small>Registered customers</small>
          </article>

          <article className="admin-stat-card">
            <span>Total Sellers</span>
            <strong>{loading ? "..." : sellers.length}</strong>
            <small>Registered sellers</small>
          </article>

          <article className="admin-stat-card">
            <span>Total Products</span>
            <strong>{loading ? "..." : products.length}</strong>
            <small>All listed products</small>
          </article>

          <article className="admin-stat-card">
            <span>Active Products</span>
            <strong>{loading ? "..." : activeProducts.length}</strong>
            <small>Currently active listings</small>
          </article>
        </section>

        <section className="admin-overview-grid">
          <article className="admin-overview-card">
            <p className="eyebrow">ACCOUNT SECURITY</p>
            <h2>Blocked Accounts</h2>
            <strong className="admin-overview-number">
              {loading ? "..." : blockedUsers.length}
            </strong>
            <p>Customers and sellers currently blocked.</p>

            <button
              className="admin-refresh-button"
              onClick={() => setActiveSection("users")}
            >
              Manage Users
            </button>
          </article>

          <article className="admin-overview-card">
            <p className="eyebrow">STORE CATALOGUE</p>
            <h2>Manage Products</h2>
            <strong className="admin-overview-number">
              {loading ? "..." : products.length}
            </strong>
            <p>Review product listings and control their visibility.</p>

            <button
              className="admin-refresh-button"
              onClick={() => setActiveSection("products")}
            >
              View Products
            </button>
          </article>
        </section>
      </>
    );
  }

  return (
    <main className="admin-workspace">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <span>✦</span>
          <div>
            <strong>ShopSmart AI</strong>
            <small>Admin Panel</small>
          </div>
        </div>

        <p className="admin-menu-label">MAIN MENU</p>

        <nav className="admin-menu">
          <button
            className={activeSection === "overview" ? "selected" : ""}
            onClick={() => setActiveSection("overview")}
          >
            <span>▦</span> Overview
          </button>

          <button
            className={activeSection === "users" ? "selected" : ""}
            onClick={() => setActiveSection("users")}
          >
            <span>♙</span> Customers
          </button>

          <button
            className={activeSection === "sellers" ? "selected" : ""}
            onClick={() => setActiveSection("sellers")}
          >
            <span>♧</span> Sellers
          </button>

          <button
            className={activeSection === "products" ? "selected" : ""}
            onClick={() => setActiveSection("products")}
          >
            <span>▣</span> Products
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <span /> Administration workspace
        </div>
      </aside>

      <section className="admin-main-content">
        {error && <p className="admin-message error">{error}</p>}
        {notice && <p className="admin-message success">{notice}</p>}

        {activeSection === "overview" && renderOverview()}
        {activeSection === "users" && renderUsers("customer")}
        {activeSection === "sellers" && renderUsers("seller")}
        {activeSection === "products" && renderProducts()}
      </section>
    </main>
  );
}
