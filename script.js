// GlitchLine AI v0.3
// A small, local, teachable chatbot. No API keys or external services.

const chat = document.getElementById("chat");
const input = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const aiIdLabel = document.getElementById("aiId");

// Create or restore this browser's AI identity.
// This ID is an identifier, not a password or security key.
function createAIID() {
  let id = localStorage.getItem("glitchline_ai_id");

  if (!id) {
    const part = () => Math.random().toString(36).slice(2, 6).toUpperCase();
    id = `GLAI-${part()}-${part()}`;
    localStorage.setItem("glitchline_ai_id", id);
  }

  return id;
}

const aiID = createAIID();

if (aiIdLabel) {
  aiIdLabel.textContent = `AI ID: ${aiID}`;
}

// Load saved knowledge safely.
function loadKnowledge() {
  try {
    const saved = JSON.parse(localStorage.getItem("glitchline_knowledge") || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch (error) {
    console.warn("GlitchLine AI couldn't read its saved knowledge.", error);
    return {};
  }
}

let knowledge = loadKnowledge();

function saveKnowledge() {
  try {
    localStorage.setItem("glitchline_knowledge", JSON.stringify(knowledge));
    return true;
  } catch (error) {
    console.error("GlitchLine AI couldn't save its knowledge.", error);
    return false;
  }
}

// Add messages safely as text (never interpret user messages as HTML).
function addMessage(text, sender) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;
  message.textContent = text;
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;
}

// Reduce common question variations to a simpler form.
// Example: "What is a Flurb?" and "Tell me about Flurbs" -> "flurb".
function normalizeQuestion(text) {
  let normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\b(what|who|where|when|why|how|is|are|was|were|a|an|the|tell|me|about|explain|describe|please|can|could|would|you|do|does|did|please)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = normalized.split(" ").filter(Boolean);
  return words.map(word => {
    if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
  }).join(" ");
}

function findLearnedAnswer(message) {
  const wanted = normalizeQuestion(message);
  if (!wanted) return null;

  for (const question of Object.keys(knowledge)) {
    if (normalizeQuestion(question) === wanted) {
      return knowledge[question];
    }
  }

  return null;
}

function teachAI(message) {
  const instruction = message.slice(6).trim();
  const separator = instruction.indexOf("=");

  if (separator === -1) {
    return "Teaching format: Teach: question = answer";
  }

  const question = instruction.slice(0, separator).trim();
  const answer = instruction.slice(separator + 1).trim();

  if (!question || !answer) {
    return "Please provide both a question and an answer.";
  }

  knowledge[question] = answer;

  if (!saveKnowledge()) {
    delete knowledge[question];
    return "I couldn't save that lesson. Your browser storage may be full or unavailable.";
  }

  return `I learned a new answer for "${question}"!`;
}

function generateResponse(message) {
  const text = message.trim();
  const lower = text.toLowerCase();

  // Teaching command
  if (lower.startsWith("teach:")) {
    return teachAI(text);
  }

  // Check what the user has taught the AI
  const learnedAnswer = findLearnedAnswer(text);
  if (learnedAnswer !== null) {
    return learnedAnswer;
  }

  // Basic built-in responses
  if (/\b(hello|hey|hi)\b/.test(lower)) {
    return "Hello! It's nice to talk to you!";
  }

  if (lower.includes("your name")) {
    return "I'm GlitchLine AI!";
  }

  if (lower.includes("how are you")) {
    return "I'm doing great! Thanks for asking.";
  }

  if (lower.includes("what can you do")) {
    return "I can chat, remember answers you teach me, and recognize some question variations. I'm still learning!";
  }

  if (/\b(bye|goodbye)\b/.test(lower)) {
    return "Goodbye! Come back soon!";
  }

  return "I don't know how to answer that yet. You can teach me with: Teach: question = answer";
}

// Send messages from the button or Enter key.
function sendMessage() {
  const message = input.value.trim();
  if (!message) return;

  addMessage(message, "user");
  input.value = "";

  const response = generateResponse(message);
  addMessage(response, "bot");
  input.focus();
}

sendButton.addEventListener("click", sendMessage);

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

console.log("GlitchLine AI initialized!");
console.log("AI ID:", aiID);
