
import React, { useEffect, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";

const API = "http://localhost:5000/api";

const categoryImages = [
  {
    name: "Fashion",
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600"
  },
  {
    name: "Electronics",
    image: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=600"
  },
  {
    name: "Beauty",
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=600"
  },
  {
    name: "Home",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600"
  }
];

const fallbackImage =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=700";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem("user") || "null")
  );

  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);

  const [isRegister, setIsRegister] = useState(false);
  const [page, setPage] = useState("home");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const [auth, setAuth] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [productForm, setProductForm] = useState({
    name: "",
    description: "",
    price: "",
    image: "",
    stock: ""
  });

  const [editId, setEditId] = useState(null);

  const isAdmin = token && user?.role === "admin";

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (token) loadOrders();
  }, [token]);

  const loadProducts = async () => {
    try {
      const res = await fetch(`${API}/products`);
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : data.products || []);
    } catch {
      setMessage("Products load failed");
    }
  };

  const loadOrders = async () => {
    try {
      const res = await fetch(`${API}/orders/my`, { headers });
      const data = await res.json();
      if (res.ok) {
        setOrders(Array.isArray(data) ? data : data.orders || []);
      }
    } catch {
      console.log("Orders load failed");
    }
  };

  const loadAllOrders = async () => {
    try {
      const res = await fetch(`${API}/orders/all`, { headers });
      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Unable to load orders");
        return;
      }

      setAllOrders(Array.isArray(data) ? data : data.orders || []);
      setPage("adminOrders");
    } catch {
      setMessage("Admin orders load failed");
    }
  };

  const updateOrderStatus = async (id, status) => {
    try {
      const res = await fetch(`${API}/orders/${id}/status`, {
        method: "PUT",
        headers,
        body: JSON.stringify({ status })
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Status update failed");
        return;
      }

      setMessage("Order status updated successfully!");
      loadAllOrders();
      loadOrders();
    } catch {
      setMessage("Status update failed");
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();

    try {
      const endpoint = isRegister ? "register" : "login";

      const res = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(auth)
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Authentication failed");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setToken(data.token);
      setUser(data.user);
      setAuth({ name: "", email: "", password: "" });
      setMessage("Welcome to our store!");
      setPage("home");
    } catch {
      setMessage("Server connection failed");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken("");
    setUser(null);
    setCart([]);
    setOrders([]);
    setAllOrders([]);
    setPage("home");
    setMessage("Logged out successfully");
  };

  const addToCart = (product) => {
    if (!token) {
      setMessage("Please login to add products");
      return;
    }

    const existing = cart.find((item) => item.id === product.id);

    if (existing) {
      if (existing.quantity >= product.stock) {
        setMessage("Maximum available stock reached");
        return;
      }

      setCart(
        cart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      if (product.stock <= 0) {
        setMessage("Product out of stock");
        return;
      }

      setCart([...cart, { ...product, quantity: 1 }]);
    }

    setMessage("Added to your cart!");
  };

  const changeQuantity = (id, quantity) => {
    const product = products.find((p) => p.id === id);
    const qty = Number(quantity);

    if (!product || qty < 1 || qty > product.stock) return;

    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, quantity: qty } : item
      )
    );
  };

  const removeFromCart = (id) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const checkout = async () => {
    if (!cart.length) {
      setMessage("Your cart is empty");
      return;
    }

    try {
      const res = await fetch(`${API}/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          items: cart.map((item) => ({
            product_id: item.id,
            quantity: item.quantity
          }))
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Order failed");
        return;
      }

      setCart([]);
      setMessage("Your order has been placed!");
      loadProducts();
      loadOrders();
      setPage("orders");
    } catch {
      setMessage("Checkout failed");
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();

    try {
      const url = editId
        ? `${API}/products/${editId}`
        : `${API}/products`;

      const res = await fetch(url, {
        method: editId ? "PUT" : "POST",
        headers,
        body: JSON.stringify({
          ...productForm,
          price: Number(productForm.price),
          stock: Number(productForm.stock)
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Product save failed");
        return;
      }

      setMessage(editId ? "Product updated!" : "Product added!");

      setProductForm({
        name: "",
        description: "",
        price: "",
        image: "",
        stock: ""
      });

      setEditId(null);
      loadProducts();
    } catch {
      setMessage("Product save failed");
    }
  };

  const editProduct = (product) => {
    setProductForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price || "",
      image: product.image || "",
      stock: product.stock || ""
    });

    setEditId(product.id);
    setPage("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const res = await fetch(`${API}/products/${id}`, {
        method: "DELETE",
        headers
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.message || "Delete failed");
        return;
      }

      setMessage("Product deleted!");
      loadProducts();
    } catch {
      setMessage("Delete failed");
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.name?.toLowerCase().includes(search.toLowerCase()) ||
      product.description?.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      category === "All" ||
      product.category?.toLowerCase() === category.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  return (
    <div className="store">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap');

        * { box-sizing: border-box; }

        body {
          margin: 0;
          background: #faf8f4;
          font-family: 'DM Sans', sans-serif;
          color: #25231f;
        }

        .store { min-height: 100vh; background: #faf8f4; }

        .top-strip {
          background: #292720;
          color: white;
          text-align: center;
          padding: 9px;
          font-size: 12px;
          letter-spacing: 1.3px;
        }

        .main-nav {
          background: #fff;
          padding: 18px 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
          border-bottom: 1px solid #eeeae3;
        }

        .brand {
          font-family: 'Playfair Display', serif;
          font-size: 29px;
          font-weight: 700;
          color: #292720;
          cursor: pointer;
        }

        .brand span { color: #b58b58; }

        .nav-actions {
          display: flex;
          align-items: center;
          gap: 9px;
          flex-wrap: wrap;
        }

        .nav-btn {
          border: 0;
          background: transparent;
          padding: 9px 13px;
          font-size: 13px;
          color: #35322b;
          border-radius: 30px;
        }

        .nav-btn:hover { background: #f3eee5; }

        .cart-nav {
          background: #292720;
          color: white;
          border-radius: 30px;
          padding: 10px 17px;
          border: 0;
          font-size: 13px;
        }

        .hero {
          margin: 28px auto 55px;
          width: 90%;
          min-height: 420px;
          border-radius: 8px;
          overflow: hidden;
          display: flex;
          align-items: center;
          background:
            linear-gradient(90deg, rgba(28,25,20,.78), rgba(28,25,20,.08)),
            url('https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1800') center/cover;
        }

        .hero-content {
          padding: 55px;
          color: white;
          max-width: 570px;
        }

        .eyebrow {
          font-size: 12px;
          letter-spacing: 3px;
          text-transform: uppercase;
          color: #e2c49d;
          font-weight: 700;
        }

        .hero h1 {
          font-family: 'Playfair Display', serif;
          font-size: clamp(38px, 5vw, 65px);
          line-height: 1.08;
          margin: 18px 0;
        }

        .hero p {
          color: #f1eee8;
          font-size: 15px;
          line-height: 1.8;
        }

        .dark-btn {
          border: 0;
          background: #292720;
          color: white;
          padding: 13px 23px;
          border-radius: 3px;
          font-size: 13px;
          letter-spacing: .5px;
        }

        .dark-btn:hover { background: #a77b48; color: white; }

        .light-btn {
          border: 1px solid white;
          background: transparent;
          color: white;
          padding: 12px 22px;
          margin-left: 10px;
          border-radius: 3px;
        }

        .section {
          width: 90%;
          margin: 0 auto 60px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: end;
          margin-bottom: 24px;
          gap: 12px;
          flex-wrap: wrap;
        }

        .section-heading h2 {
          font-family: 'Playfair Display', serif;
          font-size: 34px;
          margin: 0;
        }

        .section-heading p {
          color: #8b867d;
          font-size: 13px;
          margin: 5px 0 0;
        }

        .category-card {
          position: relative;
          height: 220px;
          overflow: hidden;
          border-radius: 5px;
          cursor: pointer;
          background: #eee;
        }

        .category-card img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform .5s;
        }

        .category-card:hover img { transform: scale(1.07); }

        .category-label {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 100%;
          padding: 35px 15px 16px;
          color: white;
          font-family: 'Playfair Display', serif;
          font-size: 23px;
          background: linear-gradient(transparent, rgba(0,0,0,.7));
        }

        .product-card {
          background: white;
          border: 1px solid #eeeae3;
          border-radius: 5px;
          overflow: hidden;
          height: 100%;
          transition: .25s;
        }

        .product-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 30px rgba(40,35,25,.09);
        }

        .product-image {
          width: 100%;
          height: 230px;
          object-fit: cover;
          background: #f0ede7;
        }

        .product-info { padding: 17px; }

        .product-info h5 {
          font-size: 16px;
          font-weight: 600;
          margin-bottom: 7px;
        }

        .product-desc {
          font-size: 12px;
          color: #888278;
          min-height: 35px;
        }

        .product-price {
          color: #9b7144;
          font-size: 18px;
          font-weight: 700;
        }

        .stock-text {
          color: #8a867e;
          font-size: 11px;
        }

        .product-btn {
          width: 100%;
          padding: 10px;
          border: 0;
          background: #292720;
          color: white;
          font-size: 12px;
          border-radius: 3px;
          margin-top: 12px;
        }

        .product-btn:hover { background: #a77b48; }

        .search-box {
          border: 1px solid #e3ded5;
          background: white;
          padding: 12px 15px;
          width: 100%;
          max-width: 350px;
          border-radius: 3px;
          outline: none;
        }

        .filter-btn {
          background: white;
          border: 1px solid #e2ddd3;
          color: #4b463e;
          padding: 9px 17px;
          border-radius: 30px;
          font-size: 12px;
        }

        .filter-btn.active {
          background: #292720;
          color: white;
          border-color: #292720;
        }

        .feature-strip {
          background: #eee9df;
          padding: 30px 5%;
          margin: 50px 0;
        }

        .feature-item { text-align: center; padding: 12px; }
        .feature-item strong { display: block; margin: 8px 0 4px; }
        .feature-item span { color: #827b70; font-size: 12px; }

        .page-panel {
          width: 90%;
          margin: 45px auto 70px;
          background: white;
          padding: 30px;
          border: 1px solid #eeeae3;
          border-radius: 5px;
        }

        .page-title {
          font-family: 'Playfair Display', serif;
          font-size: 32px;
          margin-bottom: 25px;
        }

        .form-control, .form-select {
          border-radius: 3px;
          padding: 11px;
          border-color: #e3ded5;
        }

        .table { font-size: 13px; }
        .table th { white-space: nowrap; }

        .footer {
          background: #292720;
          color: white;
          padding: 45px 5%;
          margin-top: 60px;
        }

        .footer-brand {
          font-family: 'Playfair Display', serif;
          font-size: 28px;
        }

        .footer p {
          color: #c2bdb2;
          font-size: 13px;
          line-height: 1.8;
        }

        .message {
          width: 90%;
          margin: 18px auto;
        }

        .auth-wrap {
          min-height: 65vh;
          display: grid;
          place-items: center;
          padding: 30px;
        }

        .auth-card {
          width: 100%;
          max-width: 440px;
          background: white;
          padding: 35px;
          border: 1px solid #eeeae3;
          box-shadow: 0 10px 35px rgba(0,0,0,.04);
        }

        .auth-card h2 {
          font-family: 'Playfair Display', serif;
          text-align: center;
          margin-bottom: 25px;
        }

        @media(max-width: 700px) {
          .hero { min-height: 380px; }
          .hero-content { padding: 27px; }
          .hero h1 { font-size: 39px; }
          .main-nav { justify-content: center; }
          .nav-actions { justify-content: center; }
          .section-heading h2 { font-size: 28px; }
          .page-panel { padding: 17px; }
        }
      `}</style>

      <div className="top-strip">
        COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹999
      </div>

      <nav className="main-nav">
        <div className="brand" onClick={() => setPage("home")}>
          srikzo<span>.</span>
        </div>

        <div className="nav-actions">
          {token ? (
            <>
              <button className="nav-btn" onClick={() => setPage("home")}>
                Home
              </button>
              <button className="nav-btn" onClick={() => {
                loadOrders();
                setPage("orders");
              }}>
                My Orders
              </button>

              {isAdmin && (
                <button className="nav-btn" onClick={loadAllOrders}>
                  All Orders
                </button>
              )}

              <button className="nav-btn" onClick={() => setPage("cart")}>
                Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
              </button>

              <button className="nav-btn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <button className="dark-btn" onClick={() => setPage("login")}>
              Login / Register
            </button>
          )}

          {token && (
            <button className="cart-nav" onClick={() => setPage("cart")}>
              Bag · {cart.reduce((s, i) => s + i.quantity, 0)}
            </button>
          )}
        </div>
      </nav>

      {message && (
        <div className="alert alert-info message d-flex justify-content-between">
          <span>{message}</span>
          <button
            className="btn-close"
            onClick={() => setMessage("")}
          ></button>
        </div>
      )}

      {!token && page === "login" && (
        <div className="auth-wrap">
          <div className="auth-card">
            <h2>{isRegister ? "Create Account" : "Welcome Back"}</h2>
            <p className="text-center text-secondary mb-4">
              {isRegister
                ? "Join the srikzo shopping experience"
                : "Sign in to continue shopping"}
            </p>

            <form onSubmit={handleAuth}>
              {isRegister && (
                <input
                  className="form-control mb-3"
                  placeholder="Your Name"
                  value={auth.name}
                  onChange={(e) => setAuth({ ...auth, name: e.target.value })}
                  required
                />
              )}

              <input
                type="email"
                className="form-control mb-3"
                placeholder="Email Address"
                value={auth.email}
                onChange={(e) => setAuth({ ...auth, email: e.target.value })}
                required
              />

              <input
                type="password"
                className="form-control mb-3"
                placeholder="Password"
                value={auth.password}
                onChange={(e) => setAuth({ ...auth, password: e.target.value })}
                required
              />

              <button className="dark-btn w-100">
                {isRegister ? "Create Account" : "Sign In"}
              </button>
            </form>

            <p className="text-center mt-3 mb-0 small">
              {isRegister ? "Already registered?" : "New to srikzo?"}
              <button
                className="btn btn-link btn-sm"
                onClick={() => setIsRegister(!isRegister)}
              >
                {isRegister ? "Sign In" : "Create Account"}
              </button>
            </p>
          </div>
        </div>
      )}

      {page === "home" && (
        <>
          <section className="hero">
            <div className="hero-content">
              <div className="eyebrow">Discover the new collection</div>
              <h1>Everyday essentials. Elevated.</h1>
              <p>
                Discover thoughtfully selected fashion, technology,
                beauty and home essentials — all in one place.
              </p>
              <button
                className="dark-btn"
                onClick={() =>
                  document.getElementById("shop-products")?.scrollIntoView({
                    behavior: "smooth"
                  })
                }
              >
                EXPLORE COLLECTION
              </button>
            </div>
          </section>

          <section className="section">
            <div className="section-heading">
              <div>
                <h2>Shop by Category</h2>
                <p>Find something special in every collection.</p>
              </div>
            </div>

            <div className="row g-3">
              {categoryImages.map((item) => (
                <div className="col-6 col-md-3" key={item.name}>
                  <div
                    className="category-card"
                    onClick={() => {
                      setCategory(item.name);
                      document.getElementById("shop-products")?.scrollIntoView({
                        behavior: "smooth"
                      });
                    }}
                  >
                    <img src={item.image} alt={item.name} />
                    <div className="category-label">{item.name} →</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {isAdmin && (
            <section className="page-panel">
              <h2 className="page-title">
                {editId ? "Edit Product" : "Add New Product"}
              </h2>

              <form onSubmit={saveProduct}>
                <input
                  className="form-control mb-3"
                  placeholder="Product Name"
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                  }
                  required
                />

                <textarea
                  className="form-control mb-3"
                  placeholder="Product Description"
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value
                    })
                  }
                  required
                />

                <div className="row">
                  <div className="col-md-4 mb-3">
                    <input
                      type="number"
                      className="form-control"
                      placeholder="Price"
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm({ ...productForm, price: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4 mb-3">
                    <input
                      type="number"
                      className="form-control"
                      placeholder="Stock"
                      value={productForm.stock}
                      onChange={(e) =>
                        setProductForm({ ...productForm, stock: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="col-md-4 mb-3">
                    <input
                      className="form-control"
                      placeholder="Image URL"
                      value={productForm.image}
                      onChange={(e) =>
                        setProductForm({ ...productForm, image: e.target.value })
                      }
                    />
                  </div>
                </div>

                <button className="dark-btn">
                  {editId ? "Update Product" : "Add Product"}
                </button>

                {editId && (
                  <button
                    type="button"
                    className="btn btn-secondary ms-2"
                    onClick={() => {
                      setEditId(null);
                      setProductForm({
                        name: "",
                        description: "",
                        price: "",
                        image: "",
                        stock: ""
                      });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </form>
            </section>
          )}

          <section className="section" id="shop-products">
            <div className="section-heading">
              <div>
                <h2>Curated For You</h2>
                <p>Explore our latest products and everyday favourites.</p>
              </div>

              <input
                className="search-box"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="d-flex flex-wrap gap-2 mb-4">
              {["All", "Fashion", "Electronics", "Beauty", "Home"].map((item) => (
                <button
                  key={item}
                  className={`filter-btn ${category === item ? "active" : ""}`}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="row g-4">
              {filteredProducts.length === 0 ? (
                <div className="col-12 text-center py-5 text-secondary">
                  No products found.
                </div>
              ) : (
                filteredProducts.map((product) => (
                  <div className="col-6 col-md-4 col-lg-3" key={product.id}>
                    <div className="product-card">
                      <img
                        className="product-image"
                        src={product.image || fallbackImage}
                        alt={product.name}
                        onError={(e) => {
                          e.currentTarget.src = fallbackImage;
                        }}
                      />

                      <div className="product-info">
                        <h5>{product.name}</h5>
                        <p className="product-desc">
                          {product.description}
                        </p>

                        <div className="product-price">
                          ₹{Number(product.price).toLocaleString("en-IN")}
                        </div>

                        <div className="stock-text">
                          {product.stock > 0
                            ? `${product.stock} available`
                            : "Out of stock"}
                        </div>

                        <button
                          className="product-btn"
                          disabled={product.stock <= 0}
                          onClick={() => addToCart(product)}
                        >
                          {product.stock <= 0 ? "OUT OF STOCK" : "ADD TO BAG"}
                        </button>

                        {isAdmin && (
                          <div className="d-flex gap-2 mt-2">
                            <button
                              className="btn btn-warning btn-sm flex-fill"
                              onClick={() => editProduct(product)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-danger btn-sm flex-fill"
                              onClick={() => deleteProduct(product.id)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="feature-strip">
            <div className="row">
              <div className="col-md-4 feature-item">
                <div style={{ fontSize: 28 }}>✦</div>
                <strong>Carefully Curated</strong>
                <span>Products selected with quality in mind</span>
              </div>
              <div className="col-md-4 feature-item">
                <div style={{ fontSize: 28 }}>♧</div>
                <strong>Easy Shopping</strong>
                <span>A smooth and simple shopping experience</span>
              </div>
              <div className="col-md-4 feature-item">
                <div style={{ fontSize: 28 }}>♡</div>
                <strong>Made for Everyday</strong>
                <span>Essentials for every part of your life</span>
              </div>
            </div>
          </section>
        </>
      )}

      {page === "cart" && (
        <section className="page-panel">
          <h2 className="page-title">Your Shopping Bag</h2>

          {cart.length === 0 ? (
            <p>Your bag is empty. Explore our products to get started.</p>
          ) : (
            <>
              {cart.map((item) => (
                <div className="row align-items-center border-bottom py-3" key={item.id}>
                  <div className="col-3 col-md-2">
                    <img
                      src={item.image || fallbackImage}
                      alt={item.name}
                      style={{
                        width: "100%",
                        height: 90,
                        objectFit: "cover"
                      }}
                    />
                  </div>

                  <div className="col-9 col-md-4">
                    <strong>{item.name}</strong>
                    <div className="text-secondary small">₹{item.price}</div>
                  </div>

                  <div className="col-6 col-md-3 mt-3 mt-md-0">
                    <input
                      type="number"
                      min="1"
                      max={item.stock}
                      className="form-control"
                      value={item.quantity}
                      onChange={(e) =>
                        changeQuantity(item.id, e.target.value)
                      }
                    />
                  </div>

                  <div className="col-6 col-md-3 text-end mt-3 mt-md-0">
                    <strong>
                      ₹{(Number(item.price) * item.quantity).toFixed(2)}
                    </strong>
                    <button
                      className="btn btn-link text-danger btn-sm d-block ms-auto"
                      onClick={() => removeFromCart(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              <div className="text-end mt-4">
                <h4>Total: ₹{total.toFixed(2)}</h4>
                <button className="dark-btn mt-2" onClick={checkout}>
                  PLACE ORDER
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {page === "orders" && (
        <section className="page-panel">
          <h2 className="page-title">My Orders</h2>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Product</th>
                  <th>Quantity</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-4">
                      No orders found
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.product_name || order.name}</td>
                      <td>{order.quantity}</td>
                      <td>₹{order.total}</td>
                      <td>
                        <span className="badge bg-secondary">
                          {order.status}
                        </span>
                      </td>
                      <td>
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString()
                          : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {page === "adminOrders" && isAdmin && (
        <section className="page-panel">
          <h2 className="page-title">Customer Orders</h2>

          <div className="table-responsive">
            <table className="table table-hover align-middle">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {allOrders.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-4">
                      No orders found
                    </td>
                  </tr>
                ) : (
                  allOrders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.customer_name || order.name}</td>
                      <td>{order.customer_email || order.email}</td>
                      <td>{order.product_name || order.name}</td>
                      <td>{order.quantity}</td>
                      <td>₹{order.total}</td>
                      <td>
                        <select
                          className="form-select"
                          value={order.status || "Pending"}
                          onChange={(e) =>
                            updateOrderStatus(order.id, e.target.value)
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td>
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString()
                          : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <footer className="footer">
        <div className="row">
          <div className="col-md-5 mb-4">
            <div className="footer-brand">srikzo.</div>
            <p className="mt-3">
              A little something for every part of your life.
              Discover fashion, technology, beauty and home essentials.
            </p>
          </div>

          <div className="col-md-3 mb-3">
            <strong>Explore</strong>
            <p className="mt-3">Fashion</p>
            <p>Electronics</p>
            <p>Beauty</p>
            <p>Home</p>
          </div>

          <div className="col-md-4">
            <strong>Customer Care</strong>
            <p className="mt-3">Simple shopping. Thoughtful choices.</p>
            <p>Thank you for shopping with srikzo.</p>
          </div>
        </div>

        <hr style={{ borderColor: "#555147" }} />
        <p className="mb-0 text-center">
          © 2026 srikzo. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
