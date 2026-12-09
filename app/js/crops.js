const cropSection = document.getElementById("cropSection");
let cropDatabase = null;

async function loadCropDatabase() {
  try {
    const response = await fetch("data/crops.json");
    if (!response.ok) throw new Error("فایل محصولات پیدا نشد");
    cropDatabase = await response.json();
    renderCropDatabase();
  } catch (error) {
    cropSection.textContent = "خطا در بارگذاری محصولات: " + error.message;
  }
}

function openCropPage(crop) {
  window.location.href = "crop.html?id=" + encodeURIComponent(crop.id);
}

function renderCropDatabase() {
  if (!cropDatabase) return;

  const search = document.getElementById("cropSearch").value.trim().toLowerCase();
  const category = document.getElementById("cropCategory").value;

  cropSection.innerHTML = "";

  const groups = [
    {key:"fruit_trees", title:"🌳 درختان میوه"},
    {key:"field_crops", title:"🌾 محصولات زراعی"}
  ];

  let count = 0;

  groups.forEach(group => {
    if (category !== "all" && category !== group.key) return;

    const filtered = cropDatabase[group.key].filter(crop =>
      crop.name.includes(search) ||
      crop.english.toLowerCase().includes(search)
    );

    if (!filtered.length) return;

    const heading = document.createElement("h3");
    heading.textContent = group.title;
    cropSection.appendChild(heading);

    filtered.forEach(crop => {
      count++;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "orchard crop-button";
      card.style.cssText = "display:block;width:100%;text-align:right;cursor:pointer;color:white;background:#294638;border:1px solid #52735d;padding:16px;margin:10px 0;border-radius:10px";

      const name = document.createElement("h3");
      name.textContent = "🌱 " + crop.name;

      const english = document.createElement("p");
      english.textContent = crop.english;

      const type = document.createElement("small");
      type.textContent = crop.category + "  |  مشاهده پرونده ←";

      card.append(name, english, type);
      card.addEventListener("click", () => openCropPage(crop));

      cropSection.appendChild(card);
    });
  });

  if (!count) cropSection.textContent = "محصولی پیدا نشد.";
}

document.getElementById("cropSearch").addEventListener("input", renderCropDatabase);
document.getElementById("cropCategory").addEventListener("change", renderCropDatabase);

loadCropDatabase();
