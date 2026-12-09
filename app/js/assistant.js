document.addEventListener("DOMContentLoaded", async () => {
  const question = document.getElementById("aiQuestion");
  const button = document.getElementById("askAssistant");
  const answer = document.getElementById("aiAnswer");

  if (!question || !button || !answer) {
    console.error("WHEATPI Assistant: elements not found");
    return;
  }

  let knowledge = {};

  try {
    const response = await fetch("data/knowledge/general-fa.json");
    if (!response.ok) throw new Error("Knowledge file not found");
    knowledge = await response.json();
    console.log("WHEATPI knowledge database loaded");
  } catch (error) {
    console.error("Knowledge loading error:", error);
  }

  function findAnswer(text) {
    const normalized = text.replace(/\s+/g, " ").trim();

    for (const item of Object.values(knowledge)) {
      if (item.keywords.some(keyword => normalized.includes(keyword))) {
        return item;
      }
    }

    return null;
  }

  button.addEventListener("click", () => {
    const text = question.value.trim();

    answer.hidden = false;

    if (!text) {
      answer.textContent = "لطفاً سؤال کشاورزی خود را بنویسید.";
      return;
    }

    const result = findAnswer(text);

    if (!result) {
      answer.textContent =
        "برای این سؤال هنوز مطلبی در بانک دانش ندارم. لطفاً نام محصول و شرح مشکل را دقیق‌تر بنویس.";
      return;
    }

    answer.replaceChildren();

    const title = document.createElement("h3");
    title.textContent = "🌱 " + result.title;

    const description = document.createElement("p");
    description.textContent = result.answer;

    const heading = document.createElement("strong");
    heading.textContent = "برای بررسی دقیق‌تر:";

    const list = document.createElement("ul");

    result.questions.forEach(item => {
      const li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });

    answer.append(title, description, heading, list);
  });

  console.log("WHEATPI Assistant is ready");
});
