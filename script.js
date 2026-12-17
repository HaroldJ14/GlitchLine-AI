// GlitchLine AI v0.4
// Local chatbot with teachable answers, personal notes, and saved conversation history.
// No API keys, external services, or server required.

const chat = document.getElementById("chat");
const input = document.getElementById("userInput");
const sendButton = document.getElementById("sendButton");
const aiIdLabel = document.getElementById("aiId");

const HISTORY_KEY = "glitchline_chat_history";
const KNOWLEDGE_KEY = "glitchline_knowledge";
const MEMORY_KEY = "glitchline_memory";
const MAX_HISTORY = 30;

// This ID identifies this browser's local AI instance. It is not a password.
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
if (aiIdLabel) aiIdLabel.textContent = `AI ID: ${aiID}`;

function loadObject(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch (error) {
    console.warn(`Could not load ${key}.`, error);
    return {};
  }
}

function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(item =>
      item && (item.sender === "user" || item.sender === "bot") &&
      typeof item.text === "string"
    ).slice(-MAX_HISTORY) : [];
  } catch (error) {
    console.warn("Could not load chat history.", error);
    return [];
  }
}

let knowledge = loadObject(KNOWLEDGE_KEY);
let memory = loadObject(MEMORY_KEY);
let history = loadHistory();

function saveObject(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Could not save ${key}.`, error);
    return false;
  }
}

function saveHistory() {
  return saveObject(HISTORY_KEY, history);
}

function addMessage(text, sender, shouldSave = true) {
  const message = document.createElement("div");
  message.className = `message ${sender}`;
  message.textContent = text;
  chat.appendChild(message);
  chat.scrollTop = chat.scrollHeight;

  if (shouldSave) {
    history.push({ text, sender });
    history = history.slice(-MAX_HISTORY);
    saveHistory();
  }
}

function showSavedConversation() {
  if (history.length === 0) {
    addMessage("Hello! I'm GlitchLine AI. I'm ready to learn something new!", "bot");
    return;
  }
  history.forEach(item => addMessage(item.text, item.sender, false));
  addMessage("Welcome back! I restored our recent conversation.", "bot", false);
}

// Normalize small wording differences. This is pattern matching, not full language understanding.
function normalizeQuestion(text) {
  const normalized = text.toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\b(what|who|where|when|why|how|is|are|was|were|a|an|the|tell|me|about|explain|describe|please|can|could|would|you|do|does|did)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized.split(" ").filter(Boolean).map(word => {
    if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
    if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
  }).join(" ");
}

function teachAI(message) {
  const instruction = message.slice(6).trim();
  const separator = instruction.indexOf("=");
  if (separator === -1) return "Teaching format: Teach: question = answer";

  const question = instruction.slice(0, separator).trim();
  const answer = instruction.slice(separator + 1).trim();
  if (!question || !answer) return "Please provide both a question and an answer.";

  knowledge[question] = answer;
  if (!saveObject(KNOWLEDGE_KEY, knowledge)) {
    delete knowledge[question];
    return "I couldn't save that lesson. Browser storage may be unavailable.";
  }
  return `I learned an answer for "${question}"!`;
}

function rememberFact(message) {
  const instruction = message.slice("remember:".length).trim();
  const separator = instruction.indexOf("=");
  if (separator === -1) return "Memory format: Remember: topic = detail";

  const topic = instruction.slice(0, separator).trim();
  const detail = instruction.slice(separator + 1).trim();
  if (!topic || !detail) return "Please include both a topic and a detail.";

  const previous = memory[topic];
  memory[topic] = detail;
  if (!saveObject(MEMORY_KEY, memory)) {
    if (previous === undefined) delete memory[topic];
    else memory[topic] = previous;
    return "I couldn't save that memory. Browser storage may be unavailable.";
  }
  return `I'll remember that ${topic} = ${detail} on this browser.`;
}

function recallMemory(message) {
  const lower = message.toLowerCase().trim();
  let topic = lower.replace(/^recall:\s*/, "");
  topic = topic.replace(/^what do you remember about\s*/, "");
  topic = topic.replace(/[?!.]+$/, "").trim();

  if (!topic || topic === lower) {
    return "Try: Recall: topic  — or —  What do you remember about topic?";
  }

  const wanted = normalizeQuestion(topic);
  for (const [savedTopic, detail] of Object.entries(memory)) {
    if (normalizeQuestion(savedTopic) === wanted) {
      return `I remember: ${savedTopic} = ${detail}`;
    }
  }
  return `I don't have a saved memory about "${topic}" yet. You can teach me with: Remember: ${topic} = detail`;
}

function findLearnedAnswer(message) {
  const wanted = normalizeQuestion(message);
  if (!wanted) return null;
  for (const [question, answer] of Object.entries(knowledge)) {
    if (normalizeQuestion(question) === wanted) return answer;
  }
  return null;
}

function generateResponse(message) {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (lower.startsWith("teach:")) return teachAI(text);
  if (lower.startsWith("remember:")) return rememberFact(text);
  if (lower.startsWith("recall:") || lower.startsWith("what do you remember about")) {
    return recallMemory(text);
  }

  const learned = findLearnedAnswer(text);
  if (learned !== null) return learned;

  if (/\b(hello|hey|hi)\b/.test(lower)) return "Hello! It's nice to talk to you!";
  if (lower.includes("your name")) return "I'm GlitchLine AI!";
  if (lower.includes("how are you")) return "I'm doing great! Thanks for asking.";
  if (lower.includes("what can you do")) {
    return "I can chat, learn answers, save facts with Remember:, recall them later, and restore recent conversations. I'm still a small local AI!";
  }
  if (/\b(bye|goodbye)\b/.test(lower)) return "Goodbye! I'll keep our recent chat saved on this browser.";

  // Simple context-aware fallback for short follow-ups.
  if (/^(tell me more|more|why|how so|what about it|and then)\b/.test(lower)) {
    const lastBotMessage = [...history].reverse().find(item => item.sender === "bot");
    if (lastBotMessage) {
      return `I'm still learning how to expand on things. The last thing I said was: "${lastBotMessage.text}" You can teach me more with Remember: topic = detail.`;
    }
  }

  return "I don't know how to answer that yet. Teach me with Teach: question = answer, or save a fact with Remember: topic = detail.";
}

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

showSavedConversation();
console.log("GlitchLine AI v0.4 initialized. AI ID:", aiID);
