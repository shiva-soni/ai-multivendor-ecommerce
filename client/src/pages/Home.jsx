
import ProductCard from "../components/ProductCard";

export default function Home({
  products,
  loading,
  error,
  search,
  onAdd,
  addingId,
  message,
  token,
}) {
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-pill">✦ SMARTER WAY TO SHOP</span>
          <h1>
            Find your next
            <br />
            <span>favourite thing.</span>
          </h1>
          <p>
            Explore products from multiple sellers, all in one place.
            Discover something wonderful today.
          </p>
        </div>

        <div className="hero-decoration" aria-hidden="true">
          <div className="decoration-circle">✦</div>
          <div className="floating-card">✨ Made for you</div>
          <div className="floating-card second">🛍️ Happy shopping</div>
        </div>
      </section>

      <main className="products-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE COLLECTION</p>
            <h2>{search ? "Search Results" : "Explore Products"}</h2>
          </div>
          <span className="result-count">
            {products.length} products
          </span>
        </div>

        {message && <p className="notice" role="status">{message}</p>}
        {loading && <p className="empty-state">Loading products...</p>}
        {error && <p className="form-error">{error}</p>}

        {!loading && !error && products.length > 0 && (
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onAdd={onAdd}
                adding={addingId === product._id}
                token={token}
              />
            ))}
          </div>
        )}

        {!loading && !error && products.length === 0 && (
          <div className="empty-state">
            <span>🔎</span>
            <h3>No products found</h3>
            <p>Try another search term.</p>
          </div>
        )}
      </main>

      <footer className="footer">
        <p>✦ ShopSmart AI</p>
        <span>Discover more. Shop smarter.</span>
      </footer>
    </>
  );
}
