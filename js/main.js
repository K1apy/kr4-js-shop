document.documentElement.classList.add("js");

(() => {
  const desktop = window.matchMedia("(min-width: 1024px)");
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector("#site-navigation");
  const filtersButton = document.querySelector(".filters-toggle");
  const filtersPanel = document.querySelector("#filter-options");

  function setPanel(button, panel, open, restoreFocus = false) {
    button.setAttribute("aria-expanded", String(open));
    panel.classList.toggle("is-open", open);
    if (button === filtersButton)
      button.textContent = open ? "Скрыть" : "Показать";
    if (restoreFocus) button.focus();
  }

  if (menuButton && navigation) {
    menuButton.hidden = false;
    menuButton.addEventListener("click", () =>
      setPanel(
        menuButton,
        navigation,
        menuButton.getAttribute("aria-expanded") !== "true",
      ),
    );
    navigation.addEventListener("click", (event) => {
      if (!desktop.matches && event.target.closest("a"))
        setPanel(menuButton, navigation, false);
    });
    document.addEventListener("click", (event) => {
      if (!desktop.matches && !event.target.closest(".site-header"))
        setPanel(menuButton, navigation, false);
    });
    document.addEventListener("keydown", (event) => {
      if (
        event.key === "Escape" &&
        !desktop.matches &&
        navigation.classList.contains("is-open")
      )
        setPanel(menuButton, navigation, false, true);
    });
  }
  if (filtersButton && filtersPanel) {
    filtersButton.hidden = false;
    setPanel(filtersButton, filtersPanel, desktop.matches);
    filtersButton.addEventListener("click", () =>
      setPanel(
        filtersButton,
        filtersPanel,
        filtersButton.getAttribute("aria-expanded") !== "true",
      ),
    );
    filtersPanel.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !desktop.matches)
        setPanel(filtersButton, filtersPanel, false, true);
    });
  }
  desktop.addEventListener("change", () => {
    if (menuButton && navigation)
      setPanel(
        menuButton,
        navigation,
        desktop.matches,
        !desktop.matches && navigation.contains(document.activeElement),
      );
    if (filtersButton && filtersPanel)
      setPanel(
        filtersButton,
        filtersPanel,
        desktop.matches,
        !desktop.matches && filtersPanel.contains(document.activeElement),
      );
  });

  Shop.initInterface();
  Shop.renderPopular();
  Shop.initCatalog();
  Shop.renderComparison();
  Shop.initProduct();
  Shop.initCart();
  Shop.initOrderSummary();
  Shop.initModals();
  Shop.initValidation();
  Shop.updateInterface();
})();
