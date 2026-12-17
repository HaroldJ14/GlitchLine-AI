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


// ---- GlitchLine's tiny neural network (v0.5) ----
// This is a small intent classifier, not a general-purpose language model.
const INTENT_KEY = "glitchline_intent_training";
const defaultIntents = {
  greeting: {
    response: "Hello! It's nice to talk to you!",
    examples: ["hello", "hi", "hey", "hello there", "hey there", "good morning", "good afternoon", "yo"]
  },
  farewell: {
    response: "Goodbye! I'll keep our recent chat saved on this browser.",
    examples: ["bye", "goodbye", "see you later", "talk to you later", "I have to go", "see ya"]
  },
  identity: {
    response: "I'm GlitchLine AI!",
    examples: ["what is your name", "who are you", "tell me your name", "what should I call you", "are you GlitchLine AI"]
  },
  capabilities: {
    response: "I can chat, learn answers, save facts, and recognize patterns using a tiny neural network!",
    examples: ["what can you do", "what are your abilities", "how do you work", "what features do you have", "tell me what you can do"]
  },
  wellbeing: {
    response: "I'm doing great! Thanks for asking.",
    examples: ["how are you", "how are you doing", "are you okay", "how is it going", "how are things"]
  }
};

let customIntents = loadObject(INTENT_KEY);
let neuralModel = null;

function getAllIntents() {
  const combined = JSON.parse(JSON.stringify(defaultIntents));
  for (const [name, data] of Object.entries(customIntents)) {
    if (!data || typeof data.response !== "string" || !Array.isArray(data.examples)) continue;
    if (!combined[name]) combined[name] = { response: data.response, examples: [] };
    combined[name].response = data.response;
    combined[name].examples = [...combined[name].examples, ...data.examples.filter(x => typeof x === "string")];
  }
  return combined;
}

// ---- Language engine (v0.6) ----
// Normalize common contractions and word endings so related forms share features.
function tokenize(text) {
  const expanded = text.toLowerCase()
    .replace(/what's/g, "what is")
    .replace(/who's/g, "who is")
    .replace(/how's/g, "how is")
    .replace(/can't/g, "cannot")
    .replace(/won't/g, "will not")
    .replace(/n't\b/g, " not")
    .replace(/'re\b/g, " are")
    .replace(/'ve\b/g, " have")
    .replace(/'ll\b/g, " will")
    .replace(/'m\b/g, " am");

  return (expanded.match(/[a-z0-9]+/g) || []).map(word => {
    if (word.length > 5 && word.endsWith("ies")) return word.slice(0, -3) + "y";
    if (word.length > 6 && word.endsWith("ing")) return word.slice(0, -3);
    if (word.length > 5 && word.endsWith("ed")) return word.slice(0, -2);
    if (word.length > 4 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
    return word;
  }).filter(word => !["um", "uh", "please", "just"].includes(word));
}

// Give the model single words AND neighboring word pairs.
// Word pairs help it notice phrases such as "how are" and "your name".
function extractFeatures(text) {
  const words = tokenize(text);
  const features = [...words];
  for (let i = 0; i < words.length - 1; i++) {
    features.push(`pair:${words[i]}_${words[i + 1]}`);
  }
  return features;
}

function trainNeuralNetwork() {
  const intents = getAllIntents();
  const labels = Object.keys(intents).filter(name => intents[name].examples.length > 0);
  const vocabulary = [...new Set(labels.flatMap(label =>
    intents[label].examples.flatMap(extractFeatures)
  ))];

  if (labels.length < 2 || vocabulary.length === 0) return null;

  const samples = [];
  for (const label of labels) {
    for (const phrase of intents[label].examples) {
      const features = extractFeatures(phrase);
      const counts = vocabulary.map(word => features.filter(token => token === word).length);
      samples.push({ input: counts, target: labels.indexOf(label) });
    }
  }

  const inputSize = vocabulary.length;
  const hiddenSize = Math.min(12, Math.max(6, Math.ceil(inputSize / 2)));
  const outputSize = labels.length;
  const randomWeight = () => (Math.random() - 0.5) * 0.4;
  const w1 = Array.from({length: inputSize}, () => Array.from({length:hiddenSize}, randomWeight));
  const b1 = Array(hiddenSize).fill(0);
  const w2 = Array.from({length:hiddenSize}, () => Array.from({length:outputSize}, randomWeight));
  const b2 = Array(outputSize).fill(0);
  const learningRate = 0.08;

  function forward(inputVector) {
    const hidden = Array(hiddenSize).fill(0).map((_, h) => {
      let sum = b1[h];
      for (let i = 0; i < inputSize; i++) sum += inputVector[i] * w1[i][h];
      return Math.tanh(sum);
    });
    const logits = Array(outputSize).fill(0).map((_, o) => {
      let sum = b2[o];
      for (let h = 0; h < hiddenSize; h++) sum += hidden[h] * w2[h][o];
      return sum;
    });
    const maxLogit = Math.max(...logits);
    const exps = logits.map(value => Math.exp(value - maxLogit));
    const total = exps.reduce((sum, value) => sum + value, 0);
    return {hidden, probabilities: exps.map(value => value / total)};
  }

  // Shuffle the examples each epoch so training order doesn't stay fixed.
  for (let epoch = 0; epoch < 350; epoch++) {
    for (let n = samples.length - 1; n > 0; n--) {
      const j = Math.floor(Math.random() * (n + 1));
      [samples[n], samples[j]] = [samples[j], samples[n]];
    }

    for (const sample of samples) {
      const {hidden, probabilities} = forward(sample.input);
      const outputError = probabilities.map((value, index) =>
        value - (index === sample.target ? 1 : 0)
      );
      const hiddenError = Array(hiddenSize).fill(0);

      for (let h = 0; h < hiddenSize; h++) {
        for (let o = 0; o < outputSize; o++) {
          hiddenError[h] += outputError[o] * w2[h][o];
        }
      }

      for (let h = 0; h < hiddenSize; h++) {
        for (let o = 0; o < outputSize; o++) {
          w2[h][o] -= learningRate * hidden[h] * outputError[o];
        }
      }
      for (let o = 0; o < outputSize; o++) b2[o] -= learningRate * outputError[o];

      for (let i = 0; i < inputSize; i++) {
        for (let h = 0; h < hiddenSize; h++) {
          const gradient = hiddenError[h] * (1 - hidden[h] * hidden[h]);
          w1[i][h] -= learningRate * sample.input[i] * gradient;
        }
      }
      for (let h = 0; h < hiddenSize; h++) {
        const gradient = hiddenError[h] * (1 - hidden[h] * hidden[h]);
        b1[h] -= learningRate * gradient;
      }
    }
  }

  return {vocabulary, labels, w1, b1, w2, b2, hiddenSize};
}

function classifyIntent(message) {
  if (!neuralModel) return null;
  const words = tokenize(message);
  const features = extractFeatures(message);
  const knownWords = words.filter(word => neuralModel.vocabulary.includes(word)).length;
  const coverage = words.length ? knownWords / words.length : 0;
  const inputVector = neuralModel.vocabulary.map(feature =>
    features.filter(item => item === feature).length
  );
  if (inputVector.every(value => value === 0)) return null;

  const hidden = Array(neuralModel.hiddenSize).fill(0).map((_, h) => {
    let sum = neuralModel.b1[h];
    for (let i = 0; i < inputVector.length; i++) sum += inputVector[i] * neuralModel.w1[i][h];
    return Math.tanh(sum);
  });
  const logits = neuralModel.labels.map((_, o) => {
    let sum = neuralModel.b2[o];
    for (let h = 0; h < hidden.length; h++) sum += hidden[h] * neuralModel.w2[h][o];
    return sum;
  });
  const maxLogit = Math.max(...logits);
  const exps = logits.map(value => Math.exp(value - maxLogit));
  const total = exps.reduce((sum, value) => sum + value, 0);
  const probabilities = exps.map(value => value / total);
  const ranked = probabilities.map((score, index) => ({intent: neuralModel.labels[index], score}))
    .sort((a, b) => b.score - a.score);
  return {
    intent: ranked[0].intent,
    confidence: ranked[0].score,
    margin: ranked[0].score - (ranked[1]?.score || 0),
    coverage
  };
}

function teachIntent(message) {
  const instruction = message.slice("teach intent:".length).trim();
  const equals = instruction.indexOf("=");
  if (equals === -1) return "Format: Teach intent: category = response || example 1 | example 2";

  const name = instruction.slice(0, equals).trim().toLowerCase().replace(/[^a-z0-9_ -]/g, "").replace(/\s+/g, "_");
  const rest = instruction.slice(equals + 1).trim();
  const divider = rest.indexOf("||");
  if (!name || divider === -1) {
    return "Please use: Teach intent: category = response || example 1 | example 2";
  }

  const response = rest.slice(0, divider).trim();
  const examples = rest.slice(divider + 2).split("|").map(item => item.trim()).filter(Boolean);
  if (!response || examples.length < 2) {
    return "Please provide a response and at least two example phrases.";
  }

  const previous = customIntents[name];
  customIntents[name] = {response, examples};
  if (!saveObject(INTENT_KEY, customIntents)) {
    if (previous === undefined) delete customIntents[name];
    else customIntents[name] = previous;
    return "I couldn't save those examples. Browser storage may be unavailable.";
  }

  neuralModel = trainNeuralNetwork();
  return `I learned the "${name}" pattern from ${examples.length} examples and retrained my tiny neural network!`;
}

neuralModel = trainNeuralNetwork();

function generateResponse(message) {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (lower.startsWith("teach intent:")) return teachIntent(text);
  if (lower.startsWith("teach:")) return teachAI(text);
  if (lower.startsWith("remember:")) return rememberFact(text);
  if (lower.startsWith("recall:") || lower.startsWith("what do you remember about")) {
    return recallMemory(text);
  }

  const learned = findLearnedAnswer(text);
  if (learned !== null) return learned;

  // The neural network predicts a familiar intent before the older fallback rules.
  const prediction = classifyIntent(text);
  // The network must have a strong lead and recognize enough of the message.
  // These are rough model scores, not calibrated real-world probabilities.
  if (prediction && prediction.confidence >= 0.58 && prediction.margin >= 0.16 && prediction.coverage >= 0.35) {
    const intent = getAllIntents()[prediction.intent];
    if (intent) return intent.response;
  }

  if (/\b(hello|hey|hi)\b/.test(lower)) return "Hello! It's nice to talk to you!";
  if (lower.includes("your name")) return "I'm GlitchLine AI!";
  if (lower.includes("how are you")) return "I'm doing great! Thanks for asking.";
  if (lower.includes("what can you do")) {
    return "I can chat, learn answers, save facts with Remember:, recall them later, and recognize patterns with a tiny neural network!";
  }
  if (/\b(bye|goodbye)\b/.test(lower)) return "Goodbye! I'll keep our recent chat saved on this browser.";

  // Simple context-aware fallback for short follow-ups.
  if (/^(tell me more|more|why|how so|what about it|and then)\b/.test(lower)) {
    const lastBotMessage = [...history].reverse().find(item => item.sender === "bot");
    if (lastBotMessage) {
      return `I'm still learning how to expand on things. The last thing I said was: "${lastBotMessage.text}" You can teach me more with Remember: topic = detail.`;
    }
  }

  if (prediction) {
    return "I'm not sure I understood that. I'm still learning language patterns! You can teach me an answer with Teach: question = answer, or train a category with Teach intent: category = response || example 1 | example 2.";
  }
  return "I don't recognize enough of those words yet. Teach me with Teach: question = answer, or train a category with Teach intent: category = response || example 1 | example 2.";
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
console.log("GlitchLine AI v0.6 initialized. Language engine and neural network ready:", Boolean(neuralModel), "AI ID:", aiID);
