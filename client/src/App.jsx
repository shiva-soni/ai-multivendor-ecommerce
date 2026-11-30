
import { useEffect, useMemo, useState } from "react";
import "./App.css";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Signin from "./pages/Signin";
import Signup from "./pages/Signup";
import MyOrders from "./pages/MyOrders";
import { apiRequest } from "./services/api";
import AdminDashboard from "./pages/AdminDashboard";
import SellerDashboard from "./pages/SellerDashboard";
import CustomerChatWidget from "./components/CustomerChatWidget";

function getTokenRole(token) {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(base64));
    return decoded.role || "";
  } catch {
    return "";
  }
}

const initialAddress = {
  fullName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
};

export default function App() {
  const [page, setPage] = useState("home");
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState([]);
  const [cartCount, setCartCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [addingId, setAddingId] = useState("");
  const [cartBusyId, setCartBusyId] = useState("");
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [shippingAddress, setShippingAddress] = useState(initialAddress);
  const [placingOrder, setPlacingOrder] = useState(false);

  const [token, setToken] = useState(
    () => localStorage.getItem("token") || ""
  );

  const [role, setRole] = useState(() =>
    getTokenRole(localStorage.getItem("token") || "")
  );

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/products");
        setProducts(Array.isArray(data) ? data : data.products || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return products;

    return products.filter((product) =>
      [product.name, product.category, product.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term))
    );
  }, [products, search]);

  const cartTotal = useMemo(() => {
    return cartItems.reduce((sum, item) => {
      const product = item.product || item;
      return sum + Number(product.price || 0) * Number(item.quantity || 0);
    }, 0);
  }, [cartItems]);

  async function refreshCart(currentToken = token) {
    if (!currentToken) {
      setCartCount(0);
      setCartItems([]);
      return;
    }

    try {
      const data = await apiRequest("/cart", {}, currentToken);
      const items = data.items || data.cart?.items || [];

      setCartItems(items);

      setCartCount(
        items.reduce((sum, item) => sum + (item.quantity || 0), 0)
      );
    } catch (err) {
      console.error("Cart loading failed:", err);
    }
  }

  useEffect(() => {
    refreshCart(token);
  }, [token]);

  async function addToCart(product) {
    if (!token) {
      setMessage("Please sign in before adding products to your cart.");
      setPage("signin");
      return;
    }

    setAddingId(product._id);
    setMessage("");

    try {
      await apiRequest(
        "/cart",
        {
          method: "POST",
          body: JSON.stringify({
            productId: product._id,
            quantity: 1,
          }),
        },
        token
      );

      await refreshCart(token);
      setMessage(`${product.name} added to your cart!`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setAddingId("");
    }
  }

  async function updateCartQuantity(productId, newQuantity) {
    if (newQuantity < 1) return;

    setCartBusyId(productId);
    setMessage("");

    try {
      await apiRequest(
        `/cart/${productId}`,
        {
          method: "PATCH",
          body: JSON.stringify({ quantity: newQuantity }),
        },
        token
      );

      await refreshCart(token);
      setMessage("Cart quantity updated.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setCartBusyId("");
    }
  }

  async function removeCartItem(productId) {
    const confirmed = window.confirm(
      "Are you sure you want to remove this product from your cart?"
    );

    if (!confirmed) return;

    setCartBusyId(productId);
    setMessage("");

    try {
      await apiRequest(
        `/cart/${productId}`,
        { method: "DELETE" },
        token
      );

      await refreshCart(token);
      setMessage("Product removed from your cart.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setCartBusyId("");
    }
  }

  function handleLogin(newToken) {
    localStorage.setItem("token", newToken);
    setToken(newToken);

    const userRole = getTokenRole(newToken);
    setRole(userRole);

    setPage(userRole === "admin" ? "admin" : "home");

    setMessage(
      userRole === "seller"
        ? "Welcome to your seller account!"
        : userRole === "admin"
          ? "Welcome to ShopSmart AI Admin Panel!"
          : "Welcome back!"
    );
  }

  function handleLogout() {
    localStorage.removeItem("token");
    setToken("");
    setRole("");
    setCartCount(0);
    setCartItems([]);
    setMessage("You have signed out.");
    setPage("home");
  }

  function handleAddressChange(event) {
    const { name, value } = event.target;

    setShippingAddress((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function placeOrder(event) {
    event.preventDefault();
    setMessage("");

    setPlacingOrder(true);

    try {
      await apiRequest(
        "/orders",
        {
          method: "POST",
          body: JSON.stringify({
            shippingAddress,
            paymentMethod: "COD",
          }),
        },
        token
      );

      await refreshCart(token);

      setCheckoutOpen(false);
      setShippingAddress(initialAddress);
      setMessage("Order placed successfully!");
      setPage("home");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  function openCheckout() {
    setMessage("");
    setShippingAddress(initialAddress);
    setCheckoutOpen(true);
  }

  return (
    <div className="app">
      <Navbar
        search={search}
        setSearch={setSearch}
        cartCount={cartCount}
        token={token}
        role={role}
        onNavigate={(nextPage) => {
          setMessage("");
          setPage(nextPage);
        }}
        onLogout={handleLogout}
      />

      {page === "signin" && (
        <Signin
          onLogin={handleLogin}
          onNavigate={setPage}
        />
      )}

      {page === "signup" && (
        <Signup onNavigate={setPage} />
      )}

      {page === "home" && (
        <Home
          products={products}
          loading={loading}
          error={error}
          search={search}
          onAdd={addToCart}
          addingId={addingId}
          message={message}
          token={token}
        />
      )}

      {(page === "seller" || page === "seller-orders") &&
        token &&
        role === "seller" && (
          <SellerDashboard
            token={token}
            initialSection={
              page === "seller-orders" ? "orders" : "dashboard"
            }
          />
        )}
      {page === "admin" && token && role === "admin" && (
        <AdminDashboard token={token} />
      )}

      {page === "orders" && token && role === "customer" && (
        <MyOrders token={token} onNavigate={setPage} />
      )}

      {page === "cart" && (
        <main className="cart-page">
          <p className="eyebrow">YOUR SHOPPING BAG</p>
          <h1>Your Cart</h1>

          {!token ? (
            <>
              <p>Please sign in to view your cart.</p>
              <button
                className="primary-button"
                onClick={() => setPage("signin")}
              >
                Sign In
              </button>
            </>
          ) : cartItems.length === 0 ? (
            <div className="empty-cart">
              <h2>Your cart is empty</h2>
              <p>Explore products to get started!</p>

              <button
                className="primary-button"
                onClick={() => setPage("home")}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <>
              <div className="cart-items-list">
                {cartItems.map((item, index) => {
                  const product = item.product || item;
                  const productId = product._id;
                  const quantity = Number(item.quantity || 1);
                  const price = Number(product.price || 0);
                  const stock = Number(product.stock || 0);
                  const isBusy = cartBusyId === productId;

                  return (
                    <article
                      className="cart-item"
                      key={productId || index}
                    >
                      {product.image && (
                        <img
                          className="cart-product-image"
                          src={product.image}
                          alt={product.name || "Product"}
                        />
                      )}

                      <div className="cart-product-details">
                        <h3>{product.name || "Product"}</h3>

                        <p>
                          Price: ₹{price.toLocaleString("en-IN")}
                        </p>

                        <p>
                          Subtotal: ₹
                          {(price * quantity).toLocaleString("en-IN")}
                        </p>

                        <div className="quantity-control">
                          <span>Quantity:</span>

                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(productId, quantity - 1)
                            }
                            disabled={isBusy || quantity <= 1}
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <strong>{quantity}</strong>

                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(productId, quantity + 1)
                            }
                            disabled={
                              isBusy ||
                              (stock > 0 && quantity >= stock)
                            }
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        {stock > 0 && (
                          <small>{stock} items available in stock</small>
                        )}

                        <button
                          type="button"
                          className="remove-cart-button"
                          onClick={() => removeCartItem(productId)}
                          disabled={isBusy}
                        >
                          {isBusy ? "Please wait..." : "Remove"}
                        </button>
                      </div>

                      <strong className="cart-item-price">
                        ₹{(price * quantity).toLocaleString("en-IN")}
                      </strong>
                    </article>
                  );
                })}
              </div>

              <div className="cart-summary">
                <h2>Order Summary</h2>

                <div className="cart-total-row">
                  <span>Total Amount</span>
                  <strong>
                    ₹{cartTotal.toLocaleString("en-IN")}
                  </strong>
                </div>

                <button
                  className="primary-button"
                  onClick={openCheckout}
                >
                  Place COD Order
                </button>
              </div>
            </>
          )}

          {message && <p className="notice">{message}</p>}
        </main>
      )}

      {checkoutOpen && page === "cart" && (
        <div className="checkout-overlay">
          <section className="checkout-modal">
            <button
              type="button"
              className="checkout-close"
              onClick={() => setCheckoutOpen(false)}
              aria-label="Close checkout"
            >
              ×
            </button>

            <p className="eyebrow">CASH ON DELIVERY</p>
            <h2>Delivery Details</h2>

            <p className="checkout-description">
              Enter your complete address to place your order.
            </p>

            <form onSubmit={placeOrder} className="checkout-form">
              <div className="checkout-field">
                <label htmlFor="fullName">Full Name</label>
                <input
                  id="fullName"
                  name="fullName"
                  value={shippingAddress.fullName}
                  onChange={handleAddressChange}
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="phone">Phone Number</label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={shippingAddress.phone}
                  onChange={handleAddressChange}
                  placeholder="10-digit mobile number"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  required
                />
              </div>

              <div className="checkout-field">
                <label htmlFor="address">House / Street Address</label>
                <textarea
                  id="address"
                  name="address"
                  value={shippingAddress.address}
                  onChange={handleAddressChange}
                  placeholder="Enter house number, street and area"
                  rows={3}
                  required
                />
              </div>

              <div className="checkout-two-columns">
                <div className="checkout-field">
                  <label htmlFor="city">City</label>
                  <input
                    id="city"
                    name="city"
                    value={shippingAddress.city}
                    onChange={handleAddressChange}
                    placeholder="City"
                    required
                  />
                </div>

                <div className="checkout-field">
                  <label htmlFor="state">State</label>
                  <input
                    id="state"
                    name="state"
                    value={shippingAddress.state}
                    onChange={handleAddressChange}
                    placeholder="State"
                    required
                  />
                </div>
              </div>

              <div className="checkout-field">
                <label htmlFor="pincode">PIN Code</label>
                <input
                  id="pincode"
                  name="pincode"
                  type="text"
                  inputMode="numeric"
                  value={shippingAddress.pincode}
                  onChange={handleAddressChange}
                  placeholder="6-digit PIN code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                />
              </div>

              <div className="checkout-payment">
                <span>Payment Method</span>
                <strong>Cash on Delivery (COD)</strong>
              </div>

              <div className="checkout-total">
                <span>Order Total</span>
                <strong>
                  ₹{cartTotal.toLocaleString("en-IN")}
                </strong>
              </div>

              <button
                type="submit"
                className="primary-button"
                disabled={placingOrder}
              >
                {placingOrder
                  ? "Placing Order..."
                  : "Confirm COD Order"}
              </button>
            </form>
          </section>
        </div>
      )}
            {token && role === "customer" && (
        <CustomerChatWidget token={token} />
      )}

    
    </div>
  );
}
