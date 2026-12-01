(() => {
  Shop.initCatalog = () => {
    const form = document.querySelector("#catalog-filter");
    const grid = document.querySelector("#catalog-grid");
    if (!form || !grid) return;
    const count = document.querySelector("#catalog-count");
    const empty = document.querySelector("#catalog-empty");
    const title = document.querySelector("#catalog-results-title");
    const normalizeText = (value) =>
      value.trim().toLocaleLowerCase("ru").replaceAll("ё", "е");
    if (new URLSearchParams(location.search).get("favorites") === "1")
      form.elements.favorites.checked = true;

    function renderCatalog() {
      const search = normalizeText(form.elements.search.value);
      const category = form.elements.category.value;
      const price = form.elements.price.value;
      const onlyAvailable = form.elements.available.checked;
      const onlyFavorites = form.elements.favorites.checked;
      const filtered = Shop.products.filter((product) => {
        return (
          normalizeText(product.title).includes(search) &&
          (category === "all" || product.category === category) &&
          (price === "any" ||
            (price === "low" && product.price <= 1000) ||
            (price === "high" && product.price > 1000)) &&
          (!onlyAvailable || product.isAvailable) &&
          (!onlyFavorites || Shop.state.favorites.includes(product.id))
        );
      });
      const sorted = [...filtered];
      if (form.elements.sort.value === "price-asc")
        sorted.sort((a, b) => a.price - b.price);
      if (form.elements.sort.value === "price-desc")
        sorted.sort((a, b) => b.price - a.price);
      if (form.elements.sort.value === "title")
        sorted.sort((a, b) => a.title.localeCompare(b.title, "ru"));
      grid.replaceChildren();
      sorted.forEach((product) => grid.append(Shop.productCard(product)));
      count.textContent = `Показано товаров: ${sorted.length} из ${Shop.products.length}`;
      empty.hidden = sorted.length !== 0;
      document.querySelector("#catalog-empty-text").textContent =
        onlyFavorites && Shop.state.favorites.length === 0
          ? "В избранном пока ничего нет. Нажмите сердечко на понравившейся вещи или сбросьте условия, чтобы увидеть весь каталог."
          : "По этому сочетанию условий ничего не найдено. Измените название, категорию или стоимость — либо сбросьте все условия одной кнопкой.";
      Shop.updateInterface();
    }

    form.addEventListener("input", (event) => {
      if (event.target.name === "search") renderCatalog();
    });
    form.addEventListener("change", renderCatalog);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      renderCatalog();
      title.focus();
      title.scrollIntoView({ block: "start" });
    });
    form.addEventListener("reset", () => requestAnimationFrame(renderCatalog));
    document
      .querySelector("#catalog-reset-empty")
      .addEventListener("click", () => {
        form.reset();
        requestAnimationFrame(() => {
          renderCatalog();
          title.focus();
        });
      });
    document.addEventListener("shop:change", () => {
      if (form.elements.favorites.checked) {
        const active = document.activeElement;
        const selectedId =
          active.closest?.("[data-product-id]")?.dataset.productId;
        renderCatalog();
        const replacement = selectedId
          ? grid.querySelector(
              `[data-product-id="${selectedId}"] [data-action="favorite"]`,
            )
          : null;
        if (selectedId) (replacement || title).focus();
      }
    });
    renderCatalog();
  };

  Shop.renderPopular = () => {
    const container = document.querySelector("#popular-products");
    if (!container) return;
    container.replaceChildren();
    Shop.products
      .filter((product) => product.featured)
      .forEach((product) => container.append(Shop.productCard(product)));
  };

  Shop.renderComparison = () => {
    const container = document.querySelector("#comparison-content");
    if (!container) return;
    const selected = ["bottle", "bag", "kit"].map(Shop.getProduct);
    const rows = [
      ["Категория", (product) => Shop.categories[product.category]],
      [
        "Материал",
        (product) =>
          product.specs.find(([label]) => label === "Материал")?.[1] || "—",
      ],
      ["Уход", (product) => product.care],
      ["Цена", (product) => Shop.money(product.price)],
    ];
    const wrap = Shop.element("div", "table-wrap comparison-table");
    wrap.tabIndex = 0;
    wrap.setAttribute("role", "region");
    wrap.setAttribute(
      "aria-label",
      "Сравнение товаров; таблица прокручивается при необходимости",
    );
    const table = Shop.element("table", "data-table");
    table.append(Shop.element("caption", "", "Сравнение популярных товаров"));
    const head = Shop.element("thead");
    const headRow = Shop.element("tr");
    ["Что сравниваем", ...selected.map((product) => product.title)].forEach(
      (text) => {
        const cell = Shop.element("th", "", text);
        cell.scope = "col";
        headRow.append(cell);
      },
    );
    head.append(headRow);
    const body = Shop.element("tbody");
    rows.forEach(([label, value]) => {
      const row = Shop.element("tr");
      const heading = Shop.element("th", "", label);
      heading.scope = "row";
      row.append(heading);
      selected.forEach((product) =>
        row.append(Shop.element("td", "", value(product))),
      );
      body.append(row);
    });
    table.append(head, body);
    wrap.append(table);
    const cards = Shop.element("div", "table-cards comparison-cards");
    selected.forEach((product) => {
      const card = Shop.element("article", "table-card");
      const list = Shop.element("dl", "spec-list");
      rows.forEach(([label, value]) => {
        const row = Shop.element("div");
        row.append(
          Shop.element("dt", "", label),
          Shop.element("dd", "", value(product)),
        );
        list.append(row);
      });
      card.append(Shop.element("h3", "", product.title), list);
      cards.append(card);
    });
    container.replaceChildren(wrap, cards);
  };
})();
