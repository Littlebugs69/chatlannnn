const BROKER_BASE = "https://ntfy.sh";
const APP_PREFIX = "chatlan-github";

const loginScreen = document.getElementById("loginScreen");
const chatScreen = document.getElementById("chatScreen");
const nameInput = document.getElementById("nameInput");
const roomInput = document.getElementById("roomInput");
const passwordInput = document.getElementById("passwordInput");
const enterButton = document.getElementById("enterButton");
const loginError = document.getElementById("loginError");
const roomTitle = document.getElementById("roomTitle");
const connectionStatus = document.getElementById("connectionStatus");
const messages = document.getElementById("messages");
const messageForm = document.getElementById("messageForm");
const messageInput = document.getElementById("messageInput");
const leaveButton = document.getElementById("leaveButton");

let state = {
  name: "",
  room: "",
  topic: "",
  clientId: crypto.randomUUID(),
  events: null
};

function showError(text) {
  loginError.textContent = text;
  loginError.classList.remove("hidden");
}

function clearError() {
  loginError.textContent = "";
  loginError.classList.add("hidden");
}

function normalize(value) {
  return value.trim().toLowerCase();
}

function escapeHTML(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function scrollToBottom() {
  messages.scrollTop = messages.scrollHeight;
}

function nowTime() {
  return new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit"
  });
}

async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function buildTopic(room, password) {
  const secret = `${APP_PREFIX}|${normalize(room)}|${password || "sem-senha"}`;
  const hash = await sha256(secret);
  return `${APP_PREFIX}-${hash.slice(0, 48)}`;
}

function addMessage(payload, type = "other") {
  const div = document.createElement("div");
  div.className = `message ${type}`;

  if (type === "system") {
    div.textContent = payload.text;
  } else {
    div.innerHTML = `
      <div class="meta">
        ${escapeHTML(payload.name)}
        <span class="time">${escapeHTML(payload.time || nowTime())}</span>
      </div>
      <div>${escapeHTML(payload.text)}</div>
    `;
  }

  messages.appendChild(div);
  scrollToBottom();
}

function openChat() {
  loginScreen.classList.add("hidden");
  chatScreen.classList.remove("hidden");
  roomTitle.textContent = `Sala: ${state.room}`;
  messageInput.focus();
}

function connectEvents() {
  if (state.events) {
    state.events.close();
  }

  connectionStatus.textContent = "Conectando...";

  const url = `${BROKER_BASE}/${state.topic}/sse`;
  const events = new EventSource(url);
  state.events = events;

  events.onopen = () => {
    connectionStatus.textContent = "Online";
  };

  events.onerror = () => {
    connectionStatus.textContent = "Reconectando...";
  };

  events.onmessage = (event) => {
    try {
      const ntfyData = JSON.parse(event.data);

      if (!ntfyData.message) return;

      const payload = JSON.parse(ntfyData.message);

      if (payload.app !== APP_PREFIX) return;
      if (payload.clientId === state.clientId) return;

      addMessage(payload, "other");
    } catch (error) {
      console.warn("Mensagem ignorada:", error);
    }
  };
}

async function publishMessage(text) {
  const payload = {
    app: APP_PREFIX,
    clientId: state.clientId,
    name: state.name,
    text,
    time: nowTime(),
    createdAt: Date.now()
  };

  const response = await fetch(`${BROKER_BASE}/${state.topic}`, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
      "Title": `Mensagem de ${state.name}`,
      "Tags": "speech_balloon"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error("Falha ao enviar mensagem.");
  }

  addMessage(payload, "mine");
}

async function enterChat() {
  clearError();

  const name = nameInput.value.trim();
  const room = roomInput.value.trim();
  const password = passwordInput.value.trim();

  if (!name) {
    showError("Digite seu nome para entrar.");
    return;
  }

  if (!room) {
    showError("Digite o nome da sala. Seu amigo precisa usar o mesmo nome.");
    return;
  }

  enterButton.disabled = true;
  enterButton.textContent = "Entrando...";

  try {
    state.name = name;
    state.room = room;
    state.topic = await buildTopic(room, password);

    openChat();
    connectEvents();
    addMessage({ text: `Você entrou na sala ${room}.` }, "system");
  } catch (error) {
    showError("Não foi possível entrar no chat. Verifique sua internet e tente novamente.");
  } finally {
    enterButton.disabled = false;
    enterButton.textContent = "Entrar no chat";
  }
}

function leaveChat() {
  if (state.events) {
    state.events.close();
    state.events = null;
  }

  messages.innerHTML = "";
  chatScreen.classList.add("hidden");
  loginScreen.classList.remove("hidden");
  connectionStatus.textContent = "Desconectado";
}

enterButton.addEventListener("click", enterChat);

[nameInput, roomInput, passwordInput].forEach((input) => {
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      enterChat();
    }
  });
});

messageForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();
  if (!text) return;

  messageInput.value = "";
  messageInput.focus();

  try {
    await publishMessage(text);
  } catch (error) {
    addMessage({ text: "Erro ao enviar. Tente novamente." }, "system");
  }
});

leaveButton.addEventListener("click", leaveChat);

window.addEventListener("beforeunload", () => {
  if (state.events) {
    state.events.close();
  }
});
