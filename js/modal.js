(() => {
  Shop.initModals = () => {
    document.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-dialog]");
      if (!button) return;
      const dialog = document.getElementById(button.dataset.dialog);
      if (dialog && !dialog.open) dialog.showModal();
    });
    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("keydown", (event) => {
        if (event.key !== "Tab") return;
        const controls = Array.from(
          dialog.querySelectorAll(
            'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
          ),
        );
        const first = controls[0],
          last = controls[controls.length - 1];
        if (!first) return;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      });
      dialog.addEventListener("click", (event) => {
        const rect = dialog.getBoundingClientRect();
        if (
          event.target === dialog &&
          (event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom)
        )
          dialog.close();
      });
    });
  };
})();
