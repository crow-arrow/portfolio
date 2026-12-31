import samples from "./chat-samples.json";
import { AGENT_URL } from "./agent.js";
import { getLocale, t } from "./i18n.js";
import { prepareProof, takeProof } from "./proof.js";

const ANSWER_TIMEOUT = 55 * 1000;
const MAX_TURNS = 4;
const STORAGE_KEY = "portfolio-chats";
const VISITOR_KEY = "portfolio-chat-visitor";
const MAX_CHATS = 30;
const DAY = 24 * 60 * 60 * 1000;

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const phone = matchMedia("(max-width: 640px)");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const animationsOf = (element) =>
  Promise.allSettled(element.getAnimations().map((animation) => animation.finished));

export function initChat() {
  const panel = document.getElementById("chat");
  if (!panel) return;

  const openButton = document.getElementById("chat-open");
  const history = document.getElementById("chat-history");
  const search = document.getElementById("chat-search");
  const list = document.getElementById("chat-list");
  const itemTemplate = document.getElementById("chat-item");
  const title = document.getElementById("chat-title");
  const sideButton = document.getElementById("chat-side");
  const sizeButton = document.getElementById("chat-size");
  const scroller = document.getElementById("chat-scroll");
  const start = panel.querySelector(".chat__start");
  const loader = createLoader();
  const form = document.getElementById("chat-form");
  const input = document.getElementById("chat-input");
  const sendButton = document.getElementById("chat-send");
  const cards = [...panel.querySelectorAll("[data-sample]")];

  let chats = loadChats();
  let current = null;
  let isLarge = false;
  let menuOpen = false;
  let sidebarOpen = true;

  const setOpen = (isOpen) => {
    panel.hidden = !isOpen;
    openButton.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      fitToScreen();
      updateInput();
      prepareProof();
      if (!phone.matches) input.focus();
    } else {
      setMenu(false);
      openButton.focus();
    }
  };

  const updateHistory = () => {
    const isShown = isLarge ? sidebarOpen : menuOpen;
    if (isShown && (history.hidden || history.classList.contains("is-away"))) {
      search.value = "";
      renderList();
    }
    title.disabled = isLarge;
    title.setAttribute("aria-expanded", String(menuOpen));
    sideButton.setAttribute("aria-expanded", String(sidebarOpen));
    if (isLarge) moveSidebar(isShown);
    else moveMenu(isShown);
  };

  const moveSidebar = (isShown) => {
    if (!history.classList.contains("is-side")) {
      history.hidden = true;
      history.classList.add("is-side", "is-away");
      history.getBoundingClientRect();
      history.hidden = false;
      history.getBoundingClientRect();
    }
    history.classList.toggle("is-away", !isShown);
  };

  const moveMenu = async (isShown) => {
    if (history.classList.contains("is-side") && !isShown && !phone.matches) {
      history.classList.add("is-away");
      await animationsOf(history);
      if (isLarge || menuOpen) return;
    }
    history.hidden = !isShown;
    history.classList.remove("is-side", "is-away");
  };

  const setMenu = (isOpen) => {
    menuOpen = isOpen;
    updateHistory();
  };

  const setLarge = (value) => {
    if (value !== isLarge) resize();
    isLarge = value;
    menuOpen = false;
    panel.classList.toggle("is-large", isLarge);
    sizeButton.setAttribute("aria-pressed", String(isLarge));
    sizeButton.setAttribute("aria-label", t(isLarge ? "chat.shrink" : "chat.expand"));
    updateHistory();
  };

  const resize = async () => {
    panel.classList.add("is-resizing");
    await wait(0);
    await animationsOf(panel);
    if (panel.getAnimations().length) return;
    panel.classList.remove("is-resizing");
    updateInput();
  };

  const updateInput = () => {
    input.style.height = "auto";
    input.style.height = `${input.scrollHeight}px`;
    sendButton.disabled = current.busy || !input.value.trim();
  };

  const createItem = (chat) => {
    const item = itemTemplate.content.firstElementChild.cloneNode(true);
    const [openChat, remove] = item.children;
    item.classList.toggle("is-current", chat === current);
    openChat.firstElementChild.textContent = nameOf(chat);
    openChat.lastElementChild.textContent = ageOf(chat);
    openChat.addEventListener("click", () => showChat(chat));
    remove.setAttribute("aria-label", t("chat.remove"));
    remove.addEventListener("click", () => removeChat(chat));
    return item;
  };

  const renderList = () => {
    const query = search.value.trim().toLowerCase();
    const found = chats.filter((chat) =>
      chat.messages.some((message) => message.text.toLowerCase().includes(query)));

    list.replaceChildren();
    let group = "";
    let items = null;
    for (const chat of found) {
      if (groupOf(chat) !== group) {
        group = groupOf(chat);
        const heading = document.createElement("h3");
        heading.textContent = t(`chat.${group}`);
        items = document.createElement("ul");
        list.append(heading, items);
      }
      items.append(createItem(chat));
    }
    if (!found.length) {
      const empty = document.createElement("p");
      empty.textContent = t(query ? "chat.noMatch" : "chat.none");
      list.append(empty);
    }
  };

  const render = () => {
    title.firstElementChild.textContent = nameOf(current) || t("chat.newChat");
    panel.classList.toggle("has-messages", current.messages.length > 0);
    cards.forEach((card) => {
      card.disabled = current.busy;
      card.parentElement.hidden = current.asked.includes(card.dataset.sample);
    });
    updateInput();
    renderList();
  };

  const scrollDown = (chat) => {
    if (chat === current) scroller.scrollTop = scroller.scrollHeight;
  };

  const addMessage = (chat, kind) => {
    const message = document.createElement("div");
    message.className = `chat__message chat__message--${kind}`;
    chat.log.append(message);
    return message;
  };

  const createLog = (chat) => {
    chat.log = document.createElement("div");
    chat.log.className = "chat__log";
    chat.log.setAttribute("role", "log");
    for (const { kind, text } of chat.messages) {
      const message = addMessage(chat, kind);
      if (kind === "user") message.textContent = text;
      else for (const [block, content] of createBlocks(message, text)) block.textContent = content;
    }
  };

  const showChat = (chat) => {
    if (current) current.draft = input.value;
    current?.log.remove();
    current = chat;
    if (!chat.log) createLog(chat);
    start.before(chat.log);
    input.value = chat.draft || "";
    setMenu(false);
    render();
    scrollDown(chat);
    if (!phone.matches && !panel.hidden) input.focus();
  };

  const startChat = () => {
    if (current && !current.messages.length) {
      setMenu(false);
      input.focus();
      return;
    }
    showChat({ time: 0, messages: [], asked: [] });
  };

  const removeChat = (chat) => {
    chats = chats.filter((item) => item !== chat);
    saveChats(chats);
    if (chat !== current) {
      renderList();
      return;
    }
    const wasMenuOpen = menuOpen;
    startChat();
    setMenu(wasMenuOpen);
  };

  const ask = async (question) => {
    const chat = current;
    const isAlive = () => chats.includes(chat);
    const turns = turnsOf(chat);
    chat.busy = true;
    chat.time = Date.now();
    chat.messages.push({ kind: "user", text: question });
    chats = [chat, ...chats.filter((item) => item !== chat)].slice(0, MAX_CHATS);
    saveChats(chats);
    addMessage(chat, "user").textContent = question;

    const reply = addMessage(chat, "agent");
    const thinking = document.createElement("p");
    thinking.className = "chat__thinking";
    thinking.append(loader.cloneNode(true), t("chat.thinking"));
    reply.append(thinking);
    render();
    scrollDown(chat);

    const { answer, error } = await fetchAnswer(question, turns);
    if (!isAlive()) return;
    const text = answer || t(`chat.${error}`);
    chat.messages.push({ kind: "agent", text, failed: Boolean(error) });
    saveChats(chats);
    await write(reply, text, isAlive, () => scrollDown(chat));
    chat.busy = false;
    if (chat === current) render();
    scrollDown(chat);
  };

  openButton.addEventListener("click", () => setOpen(panel.hidden));
  document.getElementById("chat-close").addEventListener("click", () => setOpen(false));
  panel.querySelectorAll(".js-chat-new").forEach((button) => {
    button.addEventListener("click", startChat);
  });
  title.addEventListener("click", () => {
    setMenu(!menuOpen);
    if (menuOpen && !phone.matches) search.focus();
  });
  sideButton.addEventListener("click", () => {
    sidebarOpen = !sidebarOpen;
    updateHistory();
  });
  search.addEventListener("input", renderList);
  sizeButton.addEventListener("click", () => setLarge(!isLarge));
  phone.addEventListener("change", () => setLarge(false));
  document.addEventListener("pointerdown", (event) => {
    if (menuOpen && !history.contains(event.target) && !title.contains(event.target)) setMenu(false);
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (menuOpen) {
      setMenu(false);
      title.focus();
    } else {
      setOpen(false);
    }
  });

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      current.asked.push(card.dataset.sample);
      ask(samples[getLocale()][card.dataset.sample]);
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (current.busy || !question) return;
    input.value = "";
    ask(question);
  });
  input.addEventListener("input", () => {
    updateInput();
    prepareProof();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });

  const canvas = document.getElementById("chat-canvas");
  const orb = panel.querySelector(".chat__orb");
  const limit = (value) => Math.max(-1, Math.min(1, value));
  const leanOrb = (dx, dy) => {
    orb.style.setProperty("--dx", dx.toFixed(3));
    orb.style.setProperty("--dy", dy.toFixed(3));
  };
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    for (const lit of [canvas, event.target.closest(".chat__card")]) {
      if (!lit) continue;
      const box = lit.getBoundingClientRect();
      lit.style.setProperty("--x", `${event.clientX - box.left}px`);
      lit.style.setProperty("--y", `${event.clientY - box.top}px`);
    }
    canvas.classList.add("is-lit");

    if (calm.matches || !orb.offsetParent) return;
    const middle = orb.offsetParent.getBoundingClientRect();
    const x = middle.left + orb.offsetLeft + orb.offsetWidth / 2;
    const y = middle.top + orb.offsetTop + orb.offsetHeight / 2 - scroller.scrollTop;
    leanOrb(limit((event.clientX - x) / 180), limit((event.clientY - y) / 180));
  });
  canvas.addEventListener("pointerleave", () => {
    canvas.classList.remove("is-lit");
    leanOrb(0, 0);
  });

  const fitToScreen = () => {
    const view = window.visualViewport;
    if (!view || panel.hidden) return;
    panel.style.setProperty("--view-height", `${view.height}px`);
    panel.style.setProperty("--view-top", `${view.offsetTop}px`);
  };
  window.visualViewport?.addEventListener("resize", fitToScreen);
  window.visualViewport?.addEventListener("scroll", fitToScreen);

  document.addEventListener("localechange", () => {
    render();
    setLarge(isLarge);
  });
  startChat();
}

function turnsOf(chat) {
  return chat.messages
    .flatMap(({ kind, text }, index) => {
      const reply = chat.messages[index + 1];
      if (kind !== "user" || reply?.kind !== "agent" || reply.failed) return [];
      return [{ question: text, answer: reply.text }];
    })
    .slice(-MAX_TURNS);
}

async function fetchAnswer(question, history) {
  try {
    const signal = AbortSignal.timeout(ANSWER_TIMEOUT);
    let response = await sendQuestion(question, history, signal);
    if (response.status === 403) response = await sendQuestion(question, history, signal);
    if (response.status === 429) return { error: "limit" };
    const { answer } = await response.json();
    return answer ? { answer } : { error: "failed" };
  } catch {
    return { error: "failed" };
  }
}

async function sendQuestion(question, history, signal) {
  const altcha = await takeProof();
  return fetch(`${AGENT_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history, visitor: visitorOfToday(), altcha }),
    signal,
  });
}

function visitorOfToday() {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const saved = localStorage.getItem(VISITOR_KEY);
    if (saved?.startsWith(day)) return saved;
    const visitor = `${day} ${crypto.randomUUID()}`;
    localStorage.setItem(VISITOR_KEY, visitor);
    return visitor;
  } catch {
    return undefined;
  }
}

function nameOf(chat) {
  return chat.messages[0]?.text || "";
}

function groupOf(chat) {
  if (new Date(chat.time).toDateString() === new Date().toDateString()) return "today";
  return Date.now() - chat.time < 7 * DAY ? "week" : "older";
}

function ageOf(chat) {
  const minutes = Math.floor((Date.now() - chat.time) / 60000);
  if (minutes < 1) return t("chat.now");
  const [value, unit] =
    minutes < 60 ? [minutes, "minute"]
    : minutes < 1440 ? [Math.floor(minutes / 60), "hour"]
    : [Math.floor(minutes / 1440), "day"];
  return new Intl.NumberFormat(getLocale(), { style: "unit", unit, unitDisplay: "narrow" }).format(value);
}

function loadChats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    return saved.filter((chat) => chat.time && chat.messages?.length && Array.isArray(chat.asked));
  } catch {
    return [];
  }
}

function saveChats(chats) {
  try {
    const data = chats.map(({ time, messages, asked }) => ({ time, messages, asked }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

function createLoader() {
  const svg = document.getElementById("chat-loader").content.firstElementChild.cloneNode(true);
  const logo = document.querySelector(".header__logo path").getAttribute("d");
  const letters = logo.split(/(?=M)/).map((shape) => {
    const letter = document.createElementNS(svg.namespaceURI, "path");
    letter.setAttribute("class", "loader__letter");
    letter.setAttribute("d", shape);
    return letter;
  });
  svg.prepend(...letters);
  return svg;
}

function* createBlocks(target, text) {
  let list = null;
  for (const line of text.replace(/([:.]) - /g, "$1\n- ").split("\n").filter((part) => part.trim())) {
    const isItem = line.startsWith("- ");
    if (isItem && !list) {
      list = document.createElement("ul");
      target.append(list);
    }
    if (!isItem) list = null;

    const block = document.createElement(isItem ? "li" : "p");
    (list || target).append(block);
    yield [block, isItem ? line.slice(2) : line];
  }
}

async function write(target, text, isAlive, onChange) {
  target.replaceChildren();
  for (const [block, content] of createBlocks(target, text)) {
    if (calm.matches) {
      block.textContent = content;
      continue;
    }
    for (const word of content.split(/(?<=\s)/)) {
      if (!isAlive()) return;
      block.textContent += word;
      onChange();
      await wait(22);
    }
  }
}
