const toggleButton = document.querySelector("#chat-toggle");
const closeButton = document.querySelector("#chat-close");
const chatWindow = document.querySelector("#chat-window");
const loginForm = document.querySelector("#login-form");
const passwordInput = document.querySelector("#password");
const statusMessage = document.querySelector("#status");
const chatPanel = document.querySelector("#chat-panel");
const messageForm = document.querySelector("#message-form");
const nameInput = document.querySelector("#name");
const textInput = document.querySelector("#message");
const messages = document.querySelector("#messages");
const sendButton = document.querySelector("#send-button");
const maxDisplayedMessages = 100;
const encodedPassword = "bmlrYWRtaW4zMjE=";
const topic = window.CHAT_TOPIC;
const relayUrl = (window.NTFY_SERVER_URL || "https://ntfy.sh").replace(/\/+$/, "");
let eventSource;
let isUnlocked = false;

function renderMessage(message) {
  if (
    !message ||
    typeof message.name !== "string" ||
    typeof message.text !== "string" ||
    typeof message.timestamp !== "string"
  ) return;

  const item = document.createElement("li");
  const date = new Date(message.timestamp);
  const time = Number.isNaN(date.getTime()) ? "time unknown" : date.toLocaleTimeString();
  item.textContent = `[${time}] ${message.name.trim().slice(0, 40)}: ${message.text.slice(0, 500)}`;
  messages.append(item);
  while (messages.children.length > maxDisplayedMessages) {
    messages.firstElementChild.remove();
  }
  messages.scrollTop = messages.scrollHeight;
}

function connectToChat() {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(topic || "")) {
    statusMessage.textContent = "The chat is not configured correctly.";
    return;
  }
  if (eventSource) return;

  statusMessage.textContent = "Connecting to chat…";
  eventSource = new EventSource(`${relayUrl}/${topic}/sse?since=all`);
  eventSource.onopen = () => {
    statusMessage.textContent = "Chat connected.";
  };
  eventSource.onerror = () => {
    statusMessage.textContent = "Chat connection interrupted. Reconnecting…";
  };
  eventSource.onmessage = (event) => {
    let envelope;
    try {
      envelope = JSON.parse(event.data);
    } catch (error) {
      console.error("Ignoring invalid chat event from relay.", error);
      return;
    }

    if (envelope.event !== "message" || typeof envelope.message !== "string") return;
    try {
      renderMessage(JSON.parse(envelope.message));
    } catch (error) {
      console.error("Ignoring invalid chat message from relay.", error);
    }
  };
}

function setChatOpen(open) {
  if (!open) lockChat();
  chatWindow.hidden = !open;
  toggleButton.setAttribute("aria-expanded", String(open));
  toggleButton.setAttribute("aria-label", open ? "Close chat" : "Open chat");
  if (open) {
    passwordInput.focus();
  }
}

toggleButton.addEventListener("click", () => setChatOpen(chatWindow.hidden));
closeButton.addEventListener("click", () => setChatOpen(false));

function lockChat() {
  isUnlocked = false;
  if (eventSource) {
    eventSource.close();
    eventSource = undefined;
  }
  chatPanel.hidden = true;
  loginForm.hidden = false;
  messages.replaceChildren();
  passwordInput.value = "";
  statusMessage.textContent = "Enter the password to open chat.";
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const isCorrect = passwordInput.value === atob(encodedPassword);
  passwordInput.value = "";
  if (!isCorrect) {
    statusMessage.textContent = "Incorrect password. Please try again.";
    passwordInput.focus();
    return;
  }

  isUnlocked = true;
  loginForm.hidden = true;
  chatPanel.hidden = false;
  connectToChat();
  nameInput.focus();
});

messageForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!isUnlocked || !topic) {
    statusMessage.textContent = "Enter the password to open chat.";
    return;
  }
  const name = nameInput.value.trim();
  const text = textInput.value.trim();
  if (!name || !text) {
    statusMessage.textContent = "Enter your name and a message.";
    return;
  }

  sendButton.disabled = true;
  try {
    const response = await fetch(`${relayUrl}/${topic}`, {
      method: "POST",
      body: JSON.stringify({
        name: name.slice(0, 40),
        text: text.slice(0, 500),
        timestamp: new Date().toISOString(),
      }),
    });
    if (!response.ok) throw new Error(`Relay returned HTTP ${response.status}`);
    textInput.value = "";
    textInput.focus();
  } catch (error) {
    statusMessage.textContent = "Could not send your message. Please try again.";
    console.error("Could not publish chat message.", error);
  } finally {
    sendButton.disabled = false;
  }
});
