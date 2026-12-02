const toggleButton = document.querySelector("#chat-toggle");
const closeButton = document.querySelector("#chat-close");
const chatWindow = document.querySelector("#chat-window");
const statusMessage = document.querySelector("#status");
const messageForm = document.querySelector("#message-form");
const nameInput = document.querySelector("#name");
const textInput = document.querySelector("#message");
const messages = document.querySelector("#messages");
const sendButton = document.querySelector("#send-button");
const maxDisplayedMessages = 100;
const topic = window.CHAT_TOPIC;
const relayUrl = (window.NTFY_SERVER_URL || "https://ntfy.sh").replace(/\/+$/, "");
let eventSource;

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
    statusMessage.textContent = "The public chat topic is not configured correctly.";
    return;
  }
  if (eventSource) return;

  statusMessage.textContent = "Connecting to the public chat…";
  eventSource = new EventSource(`${relayUrl}/${topic}/sse?since=all`);
  eventSource.onopen = () => {
    statusMessage.textContent = "Connected. Messages are public.";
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
  chatWindow.hidden = !open;
  toggleButton.setAttribute("aria-expanded", String(open));
  toggleButton.setAttribute("aria-label", open ? "Close public chat" : "Open public chat");
  if (open) {
    connectToChat();
    textInput.focus();
  }
}

toggleButton.addEventListener("click", () => setChatOpen(chatWindow.hidden));
closeButton.addEventListener("click", () => setChatOpen(false));

messageForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!topic) {
    statusMessage.textContent = "The public chat topic is not configured.";
    return;
  }

  const name = nameInput.value.trim();
  const text = textInput.value.trim();
  if (!name || !text) {
    statusMessage.textContent = "Enter your name and a message.";
    return;
  }

  const message = {
    name,
    text,
    timestamp: new Date().toISOString(),
  };
  sendButton.disabled = true;
  try {
    const response = await fetch(`${relayUrl}/${topic}`, {
      method: "POST",
      body: JSON.stringify(message),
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
