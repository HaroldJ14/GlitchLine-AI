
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

  // Teaching system
  if (text.startsWith("teach:")) {
    const instruction = message.slice(6).trim();
    const separator = instruction.indexOf("=");

    if (separator === -1) {
      return "Teaching format: Teach: question = answer";
    }

    const question = instruction
      .slice(0, separator)
      .trim()
      .toLowerCase();

    const answer = instruction
      .slice(separator + 1)
      .trim();

    if (!question || !answer) {
      return "Please provide both a question and an answer!";
    }

    knowledge[question] = answer;
    saveKnowledge();

    return "I've learned something new! Ask me that question again.";
  }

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
    return "I'm learning new things every day!";
  }

  if (text.includes("bye")) {
    return "Goodbye! Come back soon!";
  }

  return "I don't know how to answer that yet. You can teach me!";
}


console.log("GlitchLine AI initialized!");
console.log("AI ID:", aiID);
