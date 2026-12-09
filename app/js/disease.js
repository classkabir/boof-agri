const diseaseForm = document.getElementById("diseaseForm");
const diseaseImage = document.getElementById("diseaseImage");
const diseasePreview = document.getElementById("diseasePreview");
const diseaseList = document.getElementById("diseaseList");
const diseaseStatus = document.getElementById("diseaseStatus");

let selectedImage = null;
let database;

const request = indexedDB.open("WheatPiAgroDB", 1);

request.onupgradeneeded = function(event) {
  database = event.target.result;

  if (!database.objectStoreNames.contains("diseaseCases")) {
    database.createObjectStore("diseaseCases", {keyPath: "id"});
  }
};

request.onsuccess = function(event) {
  database = event.target.result;
  showDiseaseCases();
};

request.onerror = function() {
  diseaseStatus.textContent = "خطا در راه‌اندازی پایگاه اطلاعات عکس‌ها.";
};

diseaseImage.addEventListener("change", function() {
  const file = this.files[0];
  selectedImage = null;
  diseasePreview.innerHTML = "";

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    diseaseStatus.textContent = "لطفاً یک فایل تصویری انتخاب کن.";
    this.value = "";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    diseaseStatus.textContent = "حجم عکس باید کمتر از ۱۰ مگابایت باشد.";
    this.value = "";
    return;
  }

  selectedImage = file;

  const image = document.createElement("img");
  image.src = URL.createObjectURL(file);
  image.style.width = "100%";
  image.style.maxHeight = "300px";
  image.style.objectFit = "contain";
  image.style.borderRadius = "12px";

  diseasePreview.appendChild(image);
  diseaseStatus.textContent = "عکس آماده ثبت است.";
});

diseaseForm.addEventListener("submit", function(event) {
  event.preventDefault();

  if (!database || !selectedImage) {
    diseaseStatus.textContent = "ابتدا یک عکس انتخاب کن.";
    return;
  }

  const record = {
    id: Date.now(),
    crop: document.getElementById("diseaseCrop").value,
    part: document.getElementById("diseasePart").value,
    date: document.getElementById("diseaseDate").value,
    symptoms: document.getElementById("diseaseSymptoms").value.trim(),
    image: selectedImage
  };

  const transaction = database.transaction("diseaseCases", "readwrite");
  transaction.objectStore("diseaseCases").add(record);

  transaction.oncomplete = function() {
    diseaseForm.reset();
    selectedImage = null;
    diseasePreview.innerHTML = "";
    diseaseStatus.textContent = "پرونده عکس با موفقیت ذخیره شد.";
    showDiseaseCases();
  };

  transaction.onerror = function() {
    diseaseStatus.textContent = "خطا در ذخیره پرونده.";
  };
});

function showDiseaseCases() {
  if (!database) return;

  const transaction = database.transaction("diseaseCases", "readonly");
  const store = transaction.objectStore("diseaseCases");
  const getAll = store.getAll();

  getAll.onsuccess = function() {
    diseaseList.innerHTML = "";

    if (!getAll.result.length) {
      diseaseList.textContent = "هنوز پرونده‌ای ثبت نشده است.";
      return;
    }

    getAll.result.reverse().forEach(record => {
      const card = document.createElement("div");
      card.className = "orchard";

      const title = document.createElement("h3");
      title.textContent = "🌿 " + record.crop + " - " + record.part;

      const date = document.createElement("p");
      date.textContent = "تاریخ: " + new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        year: "numeric", month: "2-digit", day: "2-digit"
      }).format(new Date(record.date + "T12:00:00"));

      const symptoms = document.createElement("p");
      symptoms.textContent = "علائم: " + record.symptoms;

      const image = document.createElement("img");
      image.src = URL.createObjectURL(record.image);
      image.style.width = "100%";
      image.style.maxHeight = "220px";
      image.style.objectFit = "contain";

      const del = document.createElement("button");
      del.type = "button";
      del.className = "delete";
      del.textContent = "حذف پرونده";

      del.addEventListener("click", function() {
        if (!confirm("این پرونده حذف شود؟")) return;

        const tx = database.transaction("diseaseCases", "readwrite");
        tx.objectStore("diseaseCases").delete(record.id);
        tx.oncomplete = showDiseaseCases;
      });

      card.append(title, date, symptoms, image, del);
      diseaseList.appendChild(card);
    });
  };
}
