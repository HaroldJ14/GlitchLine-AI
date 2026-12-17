
const chat = document.getElementById("chat");
const input = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");

// AI identity
let aiID = localStorage.getItem("glitchline_ai_id");

if (!aiID) {
  aiID = "GLAI-" + 
    Math.random().toString(36).substring(2, 6).toUpperCase() +
    "-" +
    Math.random().toString(36).substring(2, 6).toUpperCase();

  localStorage.setItem("glitchline_ai_id", aiID);
}

// Knowledge database
let knowledge = JSON.parse(
  localStorage.getItem("glitchline_knowledge") || "{}"
);

// Add a message to the chat
function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = "message " + sender;
  message.textContent = text;
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;
}

// Save knowledge
function saveKnowledge() {
  localStorage.setItem(
    "glitchline_knowledge",
    JSON.stringify(knowledge)
  );
}

// Generate a response
function generateResponse(message) {
  const text = message.toLowerCase().trim();

  // Check learned knowledge
  if (knowledge[text]) {
    return knowledge[text];
  }

  // Basic recognition
  if (text.includes("hello") || text.includes("hi")) {
    return "Hello! It's nice to talk to you!";
  }

  if (text.includes("your name")) {
    return "I'm GlitchLine AI!";
  }

  if (text.includes("how are you")) {
    return "I'm doing great! Thanks for asking.";
  }

  if (text.includes("what can you do")) {
    return "I'm still learning! You can teach me new things.";
  }

  if (text.includes("bye")) {
    return "Goodbye! Come back soon!";
  }

  return "I don't know how to answer that yet. You can teach me!";
}

// Send a message
function sendMessage() {
  const message = input.value.trim();

  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  const response = generateResponse(message);
  addMessage(response, "bot");
}

sendButton.addEventListener("click", sendMessage);

input.addEventListener("keydown", function(event) {
  if (event.key === "Enter") {
    sendMessage();
  }
});

console.log("GlitchLine AI initialized!");
console.log("AI ID:", aiID);
