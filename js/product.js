(() => {
  Shop.initProduct = () => {
    const container = document.querySelector("#product-content");
    if (!container) return;
    const requested =
      new URLSearchParams(location.search).get("id") ||
      location.hash.slice(1) ||
      "bottle";
    const product = Shop.getProduct(requested);
    if (!product) {
      const empty = Shop.element("section", "empty-state");
      const link = Shop.element("a", "button", "Вернуться в каталог ↗");
      link.href = "catalog.html";
      empty.append(
        Shop.element("h2", "", "Товар не найден"),
        Shop.element(
          "p",
          "",
          "Возможно, ссылка устарела. Все доступные вещи собраны в каталоге.",
        ),
        link,
      );
      container.append(empty);
      return;
    }
    document.querySelector("h1").textContent = product.title;
    document.title = `${product.title} — Зелёный магазин`;
    const article = Shop.element("article", "product-detail");
    article.id = product.id;
    const visual = Shop.element("div", "product-detail__visual");
    const picture = Shop.productPicture(
      product,
      "product-detail__image",
      "(min-width: 1280px) 570px, (min-width: 768px) 45vw, 95vw",
    );
    picture.querySelector("img").loading = "eager";
    visual.append(
      picture,
      Shop.element("span", "product-card__badge", product.badge),
      Shop.favoriteButton(product),
    );
    const content = Shop.element("div", "product-detail__content");
    const availability = Shop.element(
      "p",
      "availability",
      product.isAvailable ? "В наличии" : "Сейчас нет в наличии",
    );
    availability.classList.toggle(
      "availability--missing",
      !product.isAvailable,
    );
    const price = Shop.element(
      "p",
      "product-detail__price",
      Shop.money(product.price),
    );
    if (product.oldPrice)
      price.append(Shop.element("del", "", Shop.money(product.oldPrice)));
    const actions = Shop.element("div", "product-detail__actions");
    const delivery = Shop.element("button", "text-button", "Условия получения");
    delivery.type = "button";
    delivery.dataset.dialog = "delivery-dialog";
    const cart = Shop.element("a", "text-link", "Перейти в корзину ↗");
    cart.href = "cart.html";
    actions.append(Shop.addButton(product), delivery, cart);
    content.append(
      Shop.element("p", "eyebrow", Shop.categories[product.category]),
      Shop.element("h2", "", "О вещи"),
      Shop.element("p", "", product.description),
      availability,
      price,
      actions,
    );
    const tableWrap = Shop.element("div", "table-wrap product-detail__table");
    tableWrap.tabIndex = 0;
    tableWrap.setAttribute("role", "region");
    tableWrap.setAttribute("aria-label", `Характеристики: ${product.title}`);
    const table = Shop.element("table", "data-table data-table--specs");
    table.append(
      Shop.element("caption", "", `Характеристики: ${product.title}`),
    );
    const head = Shop.element("thead");
    const headRow = Shop.element("tr");
    ["Параметр", "Значение"].forEach((text) => {
      const th = Shop.element("th", "", text);
      th.scope = "col";
      headRow.append(th);
    });
    head.append(headRow);
    const body = Shop.element("tbody");
    const mobile = Shop.element("section", "table-cards");
    const mobileHeading = Shop.element("h3", "", "Характеристики");
    mobileHeading.id = "specs-title";
    mobile.setAttribute("aria-labelledby", mobileHeading.id);
    const list = Shop.element("dl", "spec-list table-card");
    product.specs.forEach(([label, value]) => {
      const tr = Shop.element("tr");
      const th = Shop.element("th", "", label);
      th.scope = "row";
      tr.append(th, Shop.element("td", "", value));
      body.append(tr);
      const item = Shop.element("div");
      item.append(Shop.element("dt", "", label), Shop.element("dd", "", value));
      list.append(item);
    });
    table.append(head, body);
    tableWrap.append(table);
    mobile.append(mobileHeading, list);
    const care = Shop.element("section", "product-care");
    care.append(
      Shop.element("h3", "", "Как ухаживать"),
      Shop.element("p", "", product.care),
    );
    content.append(tableWrap, mobile, care);
    article.append(visual, content);
    container.append(article);
  };
})();
