(() => {
  const pages = {
    home: ["dashboardPanel", "homeMenu"],
    weather: ["weatherCard"],
    orchards: ["orchardFormPanel", "orchardListPanel"],
    operations: ["operationFormPanel", "operationListPanel"],
    finance: ["financePanel"],
    profiles: ["profilePanel"],
    disease: ["diseasePanel"],
    crops: ["cropBank"],
    inventory: ["inventoryPanel"],
    irrigations: ["irrigationPanel"],
    livestock: ["livestockPanel"],
    analytics: ["analyticsPanel"],
    themes: ["themePanel"]
  };

  const allPanels = [
    "dashboardPanel", "aboutCreator", "homeMenu", "weatherCard",
    "orchardFormPanel", "orchardListPanel",
    "operationFormPanel", "operationListPanel",
    "financePanel", "profilePanel", "diseasePanel", "cropBank", "inventoryPanel", "irrigationPanel", "livestockPanel", "analyticsPanel", "themePanel"
  ];

  function showPage(page) {
    if (!pages[page]) return;

    allPanels.forEach(id => {
      const element = document.getElementById(id);
      if (element) element.style.display = pages[page].includes(id) ? "block" : "none";
    });

    document.querySelectorAll("[data-page]").forEach(button => {
      button.classList.toggle("active", button.dataset.page === page);
    });

    window.dispatchEvent(new CustomEvent("pageChanged", {
      detail: { page }
    }));
  }

  document.addEventListener("click", event => {
    const button = event.target.closest("button[data-page]");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();
    showPage(button.dataset.page);

  }, true);

  showPage("home");
})();
