(() => {
  Shop.initCart = () => {
    const list = document.querySelector("#cart-items");
    if (!list) return;
    const empty = document.querySelector("#cart-empty");
    const content = document.querySelector("#cart-content");
    const promo = document.querySelector("#promo-form");
    const promoInput = document.querySelector("#promo-code");
    const promoMessage = document.querySelector("#promo-message");
    const removePromo = document.querySelector("#promo-remove");

    function renderCart() {
      const active = document.activeElement;
      const activeItem = active.closest?.("[data-cart-id]")?.dataset.cartId;
      const activeAction = active.dataset?.action;
      const lines = Shop.getCartLines();
      empty.hidden = lines.length > 0;
      content.hidden = lines.length === 0;
      list.replaceChildren();
      lines.forEach(({ product, quantity }) => {
        const item = Shop.element("li", "cart-item");
        item.dataset.cartId = product.id;
        const picture = Shop.productPicture(
          product,
          "cart-item__image",
          "90px",
        );
        const body = Shop.element("div", "cart-item__body");
        const title = Shop.element("h3");
        const link = Shop.element("a", "", product.title);
        link.href = `product.html?id=${product.id}`;
        title.append(link);
        body.append(
          title,
          Shop.element(
            "p",
            "cart-item__unit-price",
            `${Shop.money(product.price)} за штуку`,
          ),
        );
        const controls = Shop.element("div", "quantity-control");
        const minus = Shop.element("button", "quantity-control__button", "−");
        minus.type = "button";
        minus.dataset.action = "decrease";
        minus.disabled = quantity <= 1;
        minus.setAttribute(
          "aria-label",
          `Уменьшить количество: ${product.title}`,
        );
        const input = Shop.element("input", "quantity-control__input");
        input.id = `quantity-${product.id}`;
        input.type = "number";
        input.inputMode = "numeric";
        input.min = "1";
        input.max = String(Shop.maxQuantity);
        input.step = "1";
        input.value = quantity;
        input.dataset.action = "quantity";
        const label = Shop.element(
          "label",
          "visually-hidden",
          `Количество: ${product.title}`,
        );
        label.htmlFor = input.id;
        const plus = Shop.element("button", "quantity-control__button", "+");
        plus.type = "button";
        plus.dataset.action = "increase";
        plus.disabled = quantity >= Shop.maxQuantity;
        plus.setAttribute(
          "aria-label",
          `Увеличить количество: ${product.title}`,
        );
        controls.append(minus, label, input, plus);
        const bottom = Shop.element("div", "cart-item__bottom");
        const remove = Shop.element("button", "text-button", "Удалить");
        remove.type = "button";
        remove.dataset.action = "remove";
        remove.setAttribute("aria-label", `Удалить: ${product.title}`);
        bottom.append(
          controls,
          Shop.element(
            "strong",
            "cart-item__line-total",
            Shop.money(product.price * quantity),
          ),
          remove,
        );
        body.append(bottom);
        item.append(picture, body);
        list.append(item);
      });
      Shop.renderTotals(
        document.querySelector("#cart-totals"),
        Shop.getTotals(),
      );
      removePromo.hidden = !Shop.state.promo;
      if (Shop.state.promo) {
        promoMessage.textContent = "Применён GREEN10: скидка 10% на товары.";
        if (active !== promoInput) promoInput.value = Shop.state.promo;
      } else if (active !== promoInput) {
        promoMessage.textContent = "";
      }
      if (activeItem) {
        const row = list.querySelector(`[data-cart-id="${activeItem}"]`);
        const replacement = row?.querySelector(
          `[data-action="${activeAction}"]`,
        );
        if (replacement && !replacement.disabled) replacement.focus();
        else if (row) row.querySelector("input").focus();
        else if (lines.length)
          list.querySelector('[data-action="remove"]').focus();
        else document.querySelector("#cart-empty .button").focus();
      }
    }

    list.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-action]");
      if (!button || button.disabled) return;
      const id = button.closest("[data-cart-id]").dataset.cartId;
      const item = Shop.state.cart.find((line) => line.id === id);
      if (!item) return;
      if (button.dataset.action === "remove") {
        Shop.removeFromCart(id);
        Shop.notify("Товар удалён из корзины.");
      }
      if (button.dataset.action === "increase")
        Shop.setQuantity(id, item.quantity + 1);
      if (button.dataset.action === "decrease")
        Shop.setQuantity(id, item.quantity - 1);
    });
    list.addEventListener("change", (event) => {
      const input = event.target.closest('input[data-action="quantity"]');
      if (!input) return;
      const id = input.closest("[data-cart-id]").dataset.cartId;
      const value = Number(input.value);
      if (!input.value || !Shop.setQuantity(id, value)) {
        input.value =
          Shop.state.cart.find((item) => item.id === id)?.quantity || 1;
        Shop.notify("Количество должно быть целым числом от 1 до 10.");
      }
    });
    document.querySelector("#cart-clear").addEventListener("click", () => {
      Shop.clearCart();
      Shop.notify("Корзина очищена.");
      document.querySelector("#cart-empty .button").focus();
    });
    promo.addEventListener("submit", (event) => {
      event.preventDefault();
      const code = promoInput.value.trim().toUpperCase();
      const valid = code === "GREEN10";
      promoInput.setAttribute("aria-invalid", String(!valid));
      if (valid) {
        Shop.setPromo(code);
        Shop.notify("Промокод применён. Скидка на товары — 10%.");
      } else {
        promoMessage.textContent = code
          ? "Такой промокод не найден. Попробуйте GREEN10."
          : "Введите промокод GREEN10.";
        promoInput.focus();
      }
    });
    promoInput.addEventListener("input", () => {
      promoInput.removeAttribute("aria-invalid");
      promoMessage.textContent = Shop.state.promo
        ? "Сейчас применяется GREEN10."
        : "";
    });
    removePromo.addEventListener("click", () => {
      Shop.setPromo("");
      promoInput.value = "";
      promoMessage.textContent = "Промокод убран.";
      promoInput.focus();
    });
    document.addEventListener("shop:change", renderCart);
    renderCart();
  };

  Shop.initOrderSummary = () => {
    const container = document.querySelector("#order-cart-summary");
    const form = document.querySelector("#order-form");
    if (!container || !form) return;
    function renderSummary() {
      container.replaceChildren();
      const lines = Shop.getCartLines();
      if (!lines.length) {
        const message = Shop.element(
          "p",
          "order-cart-empty",
          "Корзина пуста. Добавьте товар в каталоге, чтобы подготовить заявку.",
        );
        const link = Shop.element(
          "a",
          "button button--small",
          "Выбрать товары ↗",
        );
        link.href = "catalog.html";
        container.append(message, link);
        return;
      }
      const list = Shop.element("ul", "order-items");
      lines.forEach(({ product, quantity }) =>
        list.append(
          Shop.element(
            "li",
            "",
            `${product.title} × ${quantity} — ${Shop.money(product.price * quantity)}`,
          ),
        ),
      );
      const totals = Shop.element("dl", "totals");
      Shop.renderTotals(
        totals,
        Shop.getTotals(form.elements.delivery.value),
        true,
      );
      container.append(list, totals);
    }
    form.addEventListener("change", (event) => {
      if (event.target.name === "delivery") renderSummary();
    });
    form.addEventListener("reset", () => requestAnimationFrame(renderSummary));
    document.addEventListener("shop:change", renderSummary);
    renderSummary();
  };
})();
