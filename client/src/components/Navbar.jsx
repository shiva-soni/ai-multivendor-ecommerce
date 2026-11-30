
export default function Navbar({
  search,
  setSearch,
  cartCount,
  token,
  role,
  onNavigate,
  onLogout,
}) {
  return (
    <header className="navbar">
      <button className="brand" onClick={() => onNavigate("home")}>
        <span className="brand-icon">✦</span>
        ShopSmart <span>AI</span>
      </button>

      {token && role === "customer" && (
        <button
          className="nav-login"
          onClick={() => onNavigate("orders")}
        >
          My Orders
        </button>
      )}

      <div className="search-box">
        <span>⌕</span>
        <input
          type="search"
          placeholder="Search your next favourite..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="nav-actions">
        <button
          className="cart-button"
          onClick={() => onNavigate("cart")}
        >
          🛒 <span>Cart</span> <b>{cartCount}</b>
        </button>

        {token && role === "seller" && (
          <button
            className="nav-login"
            onClick={() => onNavigate("seller")}
          >
            Dashboard
          </button>
        )}

        {token && role === "admin" && (
          <button
            className="nav-login"
            onClick={() => onNavigate("admin")}
          >
            Admin Panel
          </button>
        )}

        {token ? (
          <button className="nav-login" onClick={onLogout}>
            Logout
          </button>
        ) : (
          <button
            className="nav-login"
            onClick={() => onNavigate("signin")}
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
