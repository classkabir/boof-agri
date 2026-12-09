(() => {
  const settingsButton = document.getElementById("settingsMenuButton");
  const settingsMenu = document.getElementById("settingsMenu");
  const accountButton = document.getElementById("userMenuButton");
  const accountPanel = document.getElementById("authCard");
  const languageSelect = document.getElementById("language");
  const creatorButton = document.getElementById("creatorInfoButton");
  const creatorCard = document.getElementById("aboutCreator");


  if (!settingsButton || !settingsMenu) return;
  if (creatorCard) creatorCard.style.display = "none";

  if (creatorButton && creatorCard) {
    creatorButton.addEventListener("click", event => {
      event.stopPropagation();
      const isOpen = creatorCard.style.display !== "none";
      creatorCard.style.display = isOpen ? "none" : "block";
      creatorButton.setAttribute("aria-expanded", String(!isOpen));
      closeSettings();

      if (!isOpen) {
        creatorCard.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }


  function closeSettings() {
    settingsMenu.hidden = true;
    settingsButton.setAttribute("aria-expanded", "false");
  }

  settingsButton.addEventListener("click", event => {
    event.stopPropagation();
    settingsMenu.hidden = !settingsMenu.hidden;
    settingsButton.setAttribute("aria-expanded", String(!settingsMenu.hidden));
  });

  document.addEventListener("click", event => {
    const themeButton = event.target.closest?.('button[data-page="themes"]');
    if (themeButton) closeSettings();
  }, true);

  settingsMenu.addEventListener("click", event => {
    if (event.target.closest('[data-page="themes"]')) {
      closeSettings();
    }
  });

  if (languageSelect) {
    languageSelect.addEventListener("change", closeSettings);
  }

  if (accountButton && accountPanel) {
    accountButton.addEventListener("click", event => {
      event.stopPropagation();
      accountPanel.hidden = !accountPanel.hidden;
      accountButton.setAttribute("aria-expanded", String(!accountPanel.hidden));
      closeSettings();
    });
  }

  document.addEventListener("click", event => {
    if (!settingsMenu.contains(event.target) &&
        !settingsButton.contains(event.target)) {
      closeSettings();
    }

    if (accountPanel && !accountPanel.hidden &&
        !accountPanel.contains(event.target) &&
        !accountButton.contains(event.target)) {
      accountPanel.hidden = true;
      accountButton.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeSettings();
      if (accountPanel) accountPanel.hidden = true;
      if (accountButton) accountButton.setAttribute("aria-expanded", "false");
    }
  });
})();
