(() => {
  const formatter = new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  });
  let messageTimer;
  Shop.money = (value) => formatter.format(value);
  Shop.element = (tag, className = "", text) => {
    const element = document.createElement(tag);
    if (className)
      element.classList.add(...className.split(" ").filter(Boolean));
    if (text !== undefined) element.textContent = text;
    return element;
  };
  Shop.notify = (message) => {
    const target = document.querySelector("#site-message");
    if (target) {
      clearTimeout(messageTimer);
      target.textContent =
        message +
        (Shop.storageAvailable
          ? ""
          : " Сохранение недоступно: изменения останутся только на открытой странице.");
      messageTimer = setTimeout(() => {
        target.textContent = "";
      }, 6000);
    }
  };
  Shop.productPicture = (
    product,
    className = "product-card__image",
    sizes = "(min-width: 1152px) 280px, (min-width: 640px) 45vw, 95vw",
  ) => {
    const picture = Shop.element("picture");
    const source = Shop.element("source");
    source.type = "image/webp";
    source.srcset = [480, 960, 1440]
      .map((width) => `images/${product.image}-${width}.webp ${width}w`)
      .join(", ");
    source.sizes = sizes;
    const image = Shop.element("img", className);
    image.src = `images/${product.image}.svg`;
    image.alt = product.alt;
    image.width = 600;
    image.height = 500;
    image.loading = "lazy";
    picture.append(source, image);
    return picture;
  };
  Shop.favoriteButton = (product) => {
    const button = Shop.element("button", "favorite-button");
    button.type = "button";
    button.dataset.action = "favorite";
    button.dataset.id = product.id;
    const symbol = Shop.element("span", "", "♡");
    symbol.setAttribute("aria-hidden", "true");
    button.append(symbol);
    return button;
  };
  Shop.addButton = (product) => {
    const button = Shop.element(
      "button",
      "button button--small",
      product.isAvailable ? "В корзину" : "Нет в наличии",
    );
    button.type = "button";
    button.dataset.action = "add";
    button.dataset.id = product.id;
    button.disabled = !product.isAvailable;
    button.setAttribute(
      "aria-label",
      product.isAvailable
        ? `В корзину: ${product.title}`
        : `Нет в наличии: ${product.title}`,
    );
    return button;
  };
  Shop.productCard = (product) => {
    const card = Shop.element("article", "product-card");
    card.dataset.productId = product.id;
    card.classList.toggle("product-card--discount", Boolean(product.oldPrice));
    const visual = Shop.element("div", "product-card__picture");
    const badge = Shop.element("span", "product-card__badge", product.badge);
    visual.append(
      badge,
      Shop.productPicture(product),
      Shop.favoriteButton(product),
    );
    const body = Shop.element("div", "product-card__body");
    const category = Shop.element(
      "p",
      "eyebrow",
      Shop.categories[product.category],
    );
    const title = Shop.element("h3", "product-card__title");
    const link = Shop.element("a", "", product.title);
    link.href = `product.html?id=${encodeURIComponent(product.id)}`;
    title.append(link);
    const description = Shop.element(
      "p",
      "product-card__description",
      product.description,
    );
    const availability = Shop.element(
      "p",
      "availability",
      product.isAvailable ? "В наличии" : "Нет в наличии",
    );
    availability.classList.toggle(
      "availability--missing",
      !product.isAvailable,
    );
    const bottom = Shop.element("div", "product-card__bottom");
    const price = Shop.element(
      "p",
      "product-card__price",
      Shop.money(product.price),
    );
    if (product.oldPrice)
      price.append(
        Shop.element(
          "del",
          "product-card__old-price",
          Shop.money(product.oldPrice),
        ),
      );
    bottom.append(price);
    const actions = Shop.element("div", "product-card__actions");
    const details = Shop.element("a", "product-card__link", "Подробнее ↗");
    details.href = link.href;
    details.setAttribute("aria-label", `Подробнее: ${product.title}`);
    actions.append(Shop.addButton(product), details);
    body.append(category, title, description, availability, bottom, actions);
    card.append(visual, body);
    return card;
  };
  Shop.renderTotals = (container, totals, withShipping = false) => {
    container.replaceChildren();
    const rows = [
      [`Товары (${totals.count} шт.)`, Shop.money(totals.subtotal)],
      [
        "Скидка GREEN10",
        totals.discount ? `−${Shop.money(totals.discount)}` : "—",
      ],
    ];
    if (withShipping)
      rows.push([
        "Доставка",
        totals.shipping ? Shop.money(totals.shipping) : "Бесплатно",
      ]);
    rows.push(["Итого", Shop.money(totals.total)]);
    rows.forEach(([label, value], index) => {
      const row = Shop.element(
        "div",
        index === rows.length - 1 ? "totals__total" : "",
      );
      row.append(Shop.element("dt", "", label), Shop.element("dd", "", value));
      container.append(row);
    });
  };
  Shop.updateInterface = () => {
    const count = Shop.getTotals().count;
    document.querySelectorAll("[data-cart-count]").forEach((element) => {
      element.textContent = count;
      element
        .closest("a")
        .setAttribute("aria-label", `Корзина, товаров: ${count}`);
    });
    document.querySelectorAll("[data-favorites-count]").forEach((element) => {
      element.textContent = Shop.state.favorites.length;
      element
        .closest("a")
        .setAttribute(
          "aria-label",
          `Избранное, товаров: ${Shop.state.favorites.length}`,
        );
    });
    document.querySelectorAll('[data-action="favorite"]').forEach((button) => {
      const product = Shop.getProduct(button.dataset.id);
      if (!product) return;
      const selected = Shop.state.favorites.includes(product.id);
      button.setAttribute("aria-pressed", String(selected));
      button.setAttribute(
        "aria-label",
        `${selected ? "Убрать из избранного" : "В избранное"}: ${product.title}`,
      );
      button.classList.toggle("is-selected", selected);
      button.firstElementChild.textContent = selected ? "♥" : "♡";
    });
  };
  Shop.initInterface = () => {
    document.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button || button.disabled) return;
      if (button.dataset.action === "add")
        Shop.notify(Shop.addToCart(button.dataset.id));
      if (button.dataset.action === "favorite") {
        const product = Shop.getProduct(button.dataset.id);
        if (!product) return;
        Shop.toggleFavorite(product.id);
        Shop.notify(
          `${Shop.state.favorites.includes(product.id) ? "В избранном" : "Убрано из избранного"}: ${product.title}.`,
        );
      }
    });
    document.addEventListener("shop:change", Shop.updateInterface);
    Shop.updateInterface();
    if (!Shop.storageAvailable)
      Shop.notify("Корзина работает на открытой странице.");
  };
})();
