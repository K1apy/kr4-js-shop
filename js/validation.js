(() => {
  Shop.initValidation = () => {
    document.querySelectorAll("form[data-validate]").forEach((form) => {
      const kind = form.dataset.validate;
      const summary = document.querySelector(`#${kind}-errors`);
      const success = document.querySelector(`#${kind}-success`);
      const progress = form.querySelector(".form-progress");
      const submit = form.querySelector('[type="submit"]');
      const submitText = submit.textContent;
      let attempted = false;
      let timer = null;
      let disabledBeforeSubmit = [];
      let cartSignature = JSON.stringify({
        cart: Shop.state.cart,
        promo: Shop.state.promo,
      });

      const rules = {
        name: (field) => {
          const value = field.value.trim();
          return value.length >= 2 && value.length <= 80
            ? ""
            : "Имя: введите от 2 до 80 символов.";
        },
        email: (field) => {
          const value = field.value.trim();
          return value.length <= 120 &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) &&
            !field.validity.typeMismatch
            ? ""
            : "Электронная почта: укажите адрес вида name@example.com.";
        },
        phone: (field) => {
          const value = field.value.trim();
          const digits = value.replace(/\D/g, "");
          return /^(?:\+7|7|8)[\d\s()-]+$/.test(value) &&
            /^[78]\d{10}$/.test(digits) &&
            value.length <= 30
            ? ""
            : "Телефон: введите 11 цифр с 7 или 8, например +7 (900) 123-45-67.";
        },
        message: (field) => {
          const length = field.value.trim().length;
          return length >= 10 && length <= 1000
            ? ""
            : "Вопрос: напишите от 10 до 1000 символов.";
        },
        comment: (field) =>
          field.value.length <= 1000
            ? ""
            : "Комментарий: не больше 1000 символов.",
        agreement: (field) =>
          field.checked
            ? ""
            : "Подтвердите согласие на учебную проверку полей.",
      };
      const fields = Array.from(form.querySelectorAll("input,textarea")).filter(
        (field) => rules[field.name],
      );
      fields.forEach((field) => {
        const errorId = `${field.id}-error`;
        const describedBy = new Set(
          (field.getAttribute("aria-describedby") || "")
            .split(" ")
            .filter(Boolean),
        );
        describedBy.add(errorId);
        field.setAttribute(
          "aria-describedby",
          Array.from(describedBy).join(" "),
        );
      });

      function showErrors() {
        const errors = [];
        fields.forEach((field) => {
          const message = rules[field.name](field);
          document.getElementById(`${field.id}-error`).textContent = message;
          field.classList.toggle("is-invalid", Boolean(message));
          if (message) {
            field.setAttribute("aria-invalid", "true");
            errors.push({ target: field, message });
          } else field.removeAttribute("aria-invalid");
        });
        if (kind === "order" && !Shop.getCartLines().length) {
          const target = document.querySelector("#order-cart-summary");
          target.tabIndex = -1;
          errors.push({
            target,
            message: "Корзина пуста: сначала добавьте товар в каталоге.",
          });
        }
        const signature = JSON.stringify(errors.map((error) => error.message));
        if (summary.dataset.signature !== signature) {
          summary.dataset.signature = signature;
          summary.replaceChildren();
          if (errors.length) {
            const list = Shop.element("ul");
            errors.forEach(({ target, message }) => {
              const item = Shop.element("li");
              const link = Shop.element("a", "", message);
              link.href = `#${target.id}`;
              item.append(link);
              list.append(item);
            });
            summary.append(
              Shop.element("p", "", `Нужно исправить: ${errors.length}.`),
              list,
            );
          }
        }
        summary.hidden = errors.length === 0;
        return errors;
      }

      function setBusy(busy) {
        form.setAttribute("aria-busy", String(busy));
        submit.disabled = busy;
        submit.textContent = busy ? "Подготавливаем…" : submitText;
        if (busy) {
          disabledBeforeSubmit = Array.from(
            form.querySelectorAll("input,select,textarea"),
          ).map((field) => [field, field.disabled]);
          disabledBeforeSubmit.forEach(([field]) => {
            field.disabled = true;
          });
        } else {
          disabledBeforeSubmit.forEach(([field, wasDisabled]) => {
            field.disabled = wasDisabled;
          });
          disabledBeforeSubmit = [];
        }
      }

      function resetMessages() {
        clearTimeout(timer);
        timer = null;
        setBusy(false);
        attempted = false;
        summary.hidden = true;
        summary.replaceChildren();
        delete summary.dataset.signature;
        success.hidden = true;
        success.replaceChildren();
        progress.textContent = "";
        fields.forEach((field) => {
          document.getElementById(`${field.id}-error`).textContent = "";
          field.removeAttribute("aria-invalid");
          field.classList.remove("is-invalid");
        });
      }

      function updateErrors() {
        if (timer !== null) return;
        success.hidden = true;
        if (attempted) showErrors();
      }

      form.addEventListener("input", updateErrors);
      form.addEventListener("change", updateErrors);
      form.addEventListener("reset", resetMessages);
      summary.addEventListener("click", (event) => {
        const link = event.target.closest("a[href]");
        if (!link) return;
        const target = document.getElementById(link.hash.slice(1));
        if (target) {
          event.preventDefault();
          target.focus();
          target.scrollIntoView({ block: "center" });
        }
      });
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (timer !== null) return;
        attempted = true;
        success.hidden = true;
        const errors = showErrors();
        if (errors.length) {
          summary.focus();
          return;
        }
        const name = form.elements.name.value.trim();
        const totals =
          kind === "order"
            ? Shop.getTotals(form.elements.delivery.value)
            : null;
        const selection =
          kind === "order"
            ? Shop.getCartLines()
                .map(
                  ({ product, quantity }) => `${product.title} × ${quantity}`,
                )
                .join(", ")
            : "";
        const message =
          kind === "feedback"
            ? form.elements.message.value.trim()
            : form.elements.comment.value.trim();
        setBusy(true);
        progress.textContent = "Проверяем и подготавливаем данные…";
        timer = setTimeout(() => {
          timer = null;
          setBusy(false);
          form.reset();
          success.replaceChildren(
            Shop.element(
              "h2",
              "",
              kind === "order" ? "Заявка подготовлена" : "Вопрос подготовлен",
            ),
            Shop.element("p", "", `${name}, поля заполнены корректно.`),
          );
          if (totals) {
            success.append(
              Shop.element("p", "", selection),
              Shop.element(
                "p",
                "success-total",
                `Итого с получением: ${Shop.money(totals.total)}.`,
              ),
            );
          }
          if (message)
            success.append(
              Shop.element(
                "p",
                "",
                `${kind === "order" ? "Комментарий" : "Ваш вопрос"}: ${message}`,
              ),
            );
          success.append(
            Shop.element(
              "p",
              "",
              "Это имитация подготовки: данные не отправлялись и не сохранялись, реальный заказ или сообщение не созданы. Поля формы очищены.",
            ),
          );
          success.hidden = false;
          success.focus();
        }, 900);
      });
      if (kind === "order") {
        document.addEventListener("shop:change", () => {
          const nextSignature = JSON.stringify({
            cart: Shop.state.cart,
            promo: Shop.state.promo,
          });
          if (cartSignature === nextSignature) return;
          cartSignature = nextSignature;
          if (timer !== null) {
            clearTimeout(timer);
            timer = null;
            setBusy(false);
            progress.textContent =
              "Состав или условия корзины изменились. Проверьте сумму и подготовьте заявку ещё раз.";
          }
          if (attempted) showErrors();
        });
      }
      form.noValidate = true;
      submit.disabled = false;
    });
  };
})();
