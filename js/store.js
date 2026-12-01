(() => {
  const key = "green-shop-v4";
  const knownProducts = new Map(
    Shop.products.map((product) => [product.id, product]),
  );
  const emptyState = () => ({ cart: [], favorites: [], promo: "" });
  Shop.storageAvailable = true;

  function normalizeState(value) {
    if (!value || typeof value !== "object" || Array.isArray(value))
      return emptyState();
    const quantities = new Map();
    if (Array.isArray(value.cart)) {
      value.cart.forEach((item) => {
        if (!item || typeof item !== "object") return;
        const product = knownProducts.get(item.id);
        if (
          !product?.isAvailable ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1
        )
          return;
        const quantity = Math.min(
          Shop.maxQuantity,
          item.quantity + (quantities.get(item.id) || 0),
        );
        quantities.set(item.id, quantity);
      });
    }
    const favorites = Array.isArray(value.favorites)
      ? [
          ...new Set(
            value.favorites.filter(
              (id) => typeof id === "string" && knownProducts.has(id),
            ),
          ),
        ]
      : [];
    return {
      cart: Array.from(quantities, ([id, quantity]) => ({ id, quantity })),
      favorites,
      promo: value.promo === "GREEN10" ? "GREEN10" : "",
    };
  }

  function readState() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return emptyState();
      try {
        return normalizeState(JSON.parse(raw));
      } catch {
        return emptyState();
      }
    } catch {
      Shop.storageAvailable = false;
      return emptyState();
    }
  }

  Shop.state = readState();
  Shop.getProduct = (id) => knownProducts.get(id);
  Shop.getCartLines = () =>
    Shop.state.cart.map((item) => ({
      product: knownProducts.get(item.id),
      quantity: item.quantity,
    }));
  Shop.getTotals = (delivery = "pickup") => {
    const lines = Shop.getCartLines();
    const subtotal = lines.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0,
    );
    const count = lines.reduce((sum, item) => sum + item.quantity, 0);
    const discount =
      Shop.state.promo === "GREEN10" ? Math.round(subtotal * 0.1) : 0;
    const shipping = count > 0 && delivery === "courier" ? 300 : 0;
    return {
      subtotal,
      discount,
      shipping,
      total: subtotal - discount + shipping,
      count,
    };
  };

  function updateState(change, reason) {
    const draft = {
      cart: Shop.state.cart.map((item) => ({ ...item })),
      favorites: [...Shop.state.favorites],
      promo: Shop.state.promo,
    };
    change(draft);
    Shop.state = normalizeState(draft);
    try {
      localStorage.setItem(key, JSON.stringify(Shop.state));
      Shop.storageAvailable = true;
    } catch {
      Shop.storageAvailable = false;
    }
    document.dispatchEvent(
      new CustomEvent("shop:change", { detail: { reason } }),
    );
  }

  Shop.addToCart = (id) => {
    const product = knownProducts.get(id);
    if (!product?.isAvailable) return "Этого товара сейчас нет в наличии.";
    const current = Shop.state.cart.find((item) => item.id === id);
    if (current?.quantity >= Shop.maxQuantity)
      return "В корзине уже 10 штук этого товара.";
    updateState((state) => {
      const item = state.cart.find((line) => line.id === id);
      if (item) item.quantity += 1;
      else state.cart.push({ id, quantity: 1 });
    }, "cart");
    return `Добавлено в корзину: ${product.title}. В корзине ${Shop.getTotals().count} шт.`;
  };
  Shop.setQuantity = (id, quantity) => {
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > Shop.maxQuantity
    )
      return false;
    updateState((state) => {
      const item = state.cart.find((line) => line.id === id);
      if (item) item.quantity = quantity;
    }, "cart");
    return true;
  };
  Shop.removeFromCart = (id) =>
    updateState((state) => {
      state.cart = state.cart.filter((item) => item.id !== id);
    }, "cart");
  Shop.clearCart = () =>
    updateState((state) => {
      state.cart = [];
      state.promo = "";
    }, "cart");
  Shop.toggleFavorite = (id) => {
    if (!knownProducts.has(id)) return;
    updateState((state) => {
      state.favorites = state.favorites.includes(id)
        ? state.favorites.filter((value) => value !== id)
        : [...state.favorites, id];
    }, "favorites");
  };
  Shop.setPromo = (value) =>
    updateState((state) => {
      state.promo = value;
    }, "promo");

  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) {
      Shop.state = readState();
      document.dispatchEvent(
        new CustomEvent("shop:change", { detail: { reason: "storage" } }),
      );
    }
  });
})();
