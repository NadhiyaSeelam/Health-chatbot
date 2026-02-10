// Utility to translate text using Google Translate API (for demo only)
async function translateText(text, targetLang, sourceLang = "auto") {
  if (targetLang === "en") return text;
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    return data[0].map(item => item[0]).join("");
  } catch (e) {
    return text; // fallback to original if error
  }
}

function addMessage(text, className) {
  const chatBox = document.getElementById("chat-box");
  const msgDiv = document.createElement("div");
  msgDiv.className = `message ${className}`;
  msgDiv.innerHTML = text;
  chatBox.appendChild(msgDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function saveRecentChat(query) {
  let chats = JSON.parse(localStorage.getItem("recentChats") || "[]");
  if (!chats.includes(query)) {
    chats.unshift(query);
    if (chats.length > 10) chats = chats.slice(0, 10);
    localStorage.setItem("recentChats", JSON.stringify(chats));
    renderRecentChats();
  }
}

function renderRecentChats() {
  const chats = JSON.parse(localStorage.getItem("recentChats") || "[]");
  const ul = document.getElementById("recent-chats");
  ul.innerHTML = "";
  chats.forEach(chat => {
    const li = document.createElement("li");
    li.textContent = chat;
    li.onclick = () => {
      document.getElementById("user-input").value = chat;
      sendMessage();
    };
    ul.appendChild(li);
  });
}

async function sendMessage() {
  const input = document.getElementById("user-input");
  const message = input.value.trim();
  if (!message) return;

  const langSelect = document.getElementById("language-select");
  const selectedLang = langSelect ? langSelect.value : "en";

  addMessage(message, "user-message");
  input.value = "";

  let messageInEnglish = message;
  if (selectedLang !== "en") {
    messageInEnglish = await translateText(message, "en", selectedLang);
  }

  const symptomsMatch = messageInEnglish.match(/^symptoms of (.+)$/i);
  const tipsMatch = messageInEnglish.match(/^tips of (.+)$/i);

  try {
    if (symptomsMatch) {
      const diseaseName = symptomsMatch[1].trim();
      const res = await fetch(`http://localhost:3001/api/disease/${encodeURIComponent(diseaseName)}`);
      if (res.ok) {
        const data = await res.json();
        let reply = `🦠 <b>Symptoms of ${data.name}:</b><br>${data.symptoms.join(", ")}`;
        if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
        addMessage(reply, "bot-message");
        saveRecentChat(message);
      } else {
        let reply = "❓ Disease not found. Please check the spelling or try another disease.";
        if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
        addMessage(reply, "bot-message");
      }
      return;
    }

    if (tipsMatch) {
      const diseaseName = tipsMatch[1].trim();
      const res = await fetch(`http://localhost:3001/api/disease/${encodeURIComponent(diseaseName)}`);
      if (res.ok) {
        const data = await res.json();
        let reply = `🦠 <b>Tips for ${data.name}:</b><br>${data.tips.join(", ")}`;
        if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
        addMessage(reply, "bot-message");
        saveRecentChat(message);
      } else {
        let reply = "❓ Disease not found. Please check the spelling or try another disease.";
        if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
        addMessage(reply, "bot-message");
      }
      return;
    }

    const res = await fetch(`http://localhost:3001/api/disease/${encodeURIComponent(messageInEnglish)}`);
    if (res.ok) {
      const data = await res.json();
      let reply = `
        🦠 <b>${data.name}</b><br>
        ${data.description}<br><br>
        <b>Symptoms:</b> ${data.symptoms.join(", ")}<br>
        <b>Tips:</b> ${data.tips.join(", ")}
      `;
      if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
      addMessage(reply, "bot-message");
      saveRecentChat(data.name);
    } else {
      const searchRes = await fetch(`http://localhost:3001/api/search/${encodeURIComponent(messageInEnglish)}`);
      if (searchRes.ok) {
        const diseases = await searchRes.json();
        let reply = `<b>Diseases matching "${messageInEnglish}":</b><br>`;
        diseases.forEach(d => {
          reply += `🦠 <b>${d.name}</b>: ${d.description}<br>`;
        });
        if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
        addMessage(reply, "bot-message");
        saveRecentChat(message);
      } else {
        let reply = "❓ Disease or symptom not found. Please check the spelling or try another query.";
        if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
        addMessage(reply, "bot-message");
      }
    }
  } catch (err) {
    console.error("Error:", err);
    let reply = "⚠ Sorry, there was a problem connecting to the server.";
    if (selectedLang !== "en") reply = await translateText(reply, selectedLang, "en");
    addMessage(reply, "bot-message");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderRecentChats();

  document.getElementById("user-input").addEventListener("keydown", function (e) {
    if (e.key === "Enter") sendMessage();
  });

  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logout);
  }
});

function logout() {
  localStorage.removeItem("isLoggedIn");
  localStorage.removeItem("userProfile");

  const userProfileDiv = document.getElementById("user-profile");
  const defaultNavDiv = document.getElementById("default-nav");
  if (userProfileDiv) userProfileDiv.style.display = "none";
  if (defaultNavDiv) defaultNavDiv.style.display = "flex";

  addMessage("👋 You have been logged out successfully!", "bot-message");
}
