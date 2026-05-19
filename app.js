const HOME = "https://example.org";
const SEARCH = "https://duckduckgo.com/?q=";

const addressBar = document.getElementById("addressBar");
const addressForm = document.getElementById("addressForm");
const viewer = document.getElementById("viewer");
const status = document.getElementById("status");
const tabsEl = document.getElementById("tabs");
const bookmarksEl = document.getElementById("bookmarks");
const historyEl = document.getElementById("history");

const state = {
  tabs: [],
  activeTabId: null,
  bookmarks: JSON.parse(localStorage.getItem("bookmarks") || "[]"),
  history: JSON.parse(localStorage.getItem("history") || "[]")
};

function normalizeInput(input) {
  const trimmed = input.trim();
  if (!trimmed) return HOME;
  try {
    if (/^https?:\/\//i.test(trimmed)) return new URL(trimmed).toString();
    if (/^[\w-]+\.[\w.-]+/.test(trimmed)) return new URL(`https://${trimmed}`).toString();
  } catch {}
  return SEARCH + encodeURIComponent(trimmed);
}

function currentTab() {
  return state.tabs.find(t => t.id === state.activeTabId);
}

function save() {
  localStorage.setItem("bookmarks", JSON.stringify(state.bookmarks));
  localStorage.setItem("history", JSON.stringify(state.history.slice(0, 100)));
}

function addHistory(url) {
  const now = new Date().toISOString();
  state.history.unshift({ url, at: now });
  state.history = state.history.slice(0, 100);
  save();
  renderHistory();
}

function navigate(urlInput, push = true) {
  const url = normalizeInput(urlInput);
  const tab = currentTab();
  if (!tab) return;

  if (push) {
    tab.backStack.push(tab.url);
    tab.forwardStack = [];
  }

  tab.url = url;
  viewer.src = url;
  addressBar.value = url;
  status.textContent = `Loading ${url}`;
  addHistory(url);
  renderTabs();
}

function createTab(url = HOME) {
  const id = crypto.randomUUID();
  state.tabs.push({ id, title: "New Tab", url, backStack: [], forwardStack: [] });
  state.activeTabId = id;
  renderTabs();
  navigate(url, false);
}

function closeTab(id) {
  state.tabs = state.tabs.filter(t => t.id !== id);
  if (!state.tabs.length) {
    createTab(HOME);
    return;
  }
  if (state.activeTabId === id) {
    state.activeTabId = state.tabs[state.tabs.length - 1].id;
    activateTab(state.activeTabId);
  }
  renderTabs();
}

function activateTab(id) {
  state.activeTabId = id;
  const tab = currentTab();
  if (!tab) return;
  addressBar.value = tab.url;
  viewer.src = tab.url;
  status.textContent = `Ready: ${tab.url}`;
  renderTabs();
}

function renderTabs() {
  tabsEl.innerHTML = "";
  state.tabs.forEach(tab => {
    const el = document.createElement("div");
    el.className = `tab ${tab.id === state.activeTabId ? "active" : ""}`;
    el.innerHTML = `<span>${tab.title}</span><button aria-label="Close">×</button>`;
    el.addEventListener("click", () => activateTab(tab.id));
    el.querySelector("button").addEventListener("click", (e) => {
      e.stopPropagation();
      closeTab(tab.id);
    });
    tabsEl.appendChild(el);
  });
}

function renderBookmarks() {
  bookmarksEl.innerHTML = "";
  state.bookmarks.forEach((b, i) => {
    const li = document.createElement("li");
    li.textContent = b;
    li.title = b;
    li.onclick = () => navigate(b, true);
    li.oncontextmenu = (e) => {
      e.preventDefault();
      state.bookmarks.splice(i, 1);
      save();
      renderBookmarks();
    };
    bookmarksEl.appendChild(li);
  });
}

function renderHistory() {
  historyEl.innerHTML = "";
  state.history.slice(0, 20).forEach(item => {
    const li = document.createElement("li");
    li.textContent = new URL(item.url).hostname;
    li.title = `${item.url}\n${item.at}`;
    li.onclick = () => navigate(item.url, true);
    historyEl.appendChild(li);
  });
}

addressForm.addEventListener("submit", (e) => {
  e.preventDefault();
  navigate(addressBar.value, true);
});

document.getElementById("newTabBtn").onclick = () => createTab(HOME);
document.getElementById("homeBtn").onclick = () => navigate(HOME, true);
document.getElementById("reloadBtn").onclick = () => {
  viewer.src = currentTab().url;
  status.textContent = `Reloaded: ${currentTab().url}`;
};
document.getElementById("backBtn").onclick = () => {
  const tab = currentTab();
  if (!tab?.backStack.length) return;
  tab.forwardStack.push(tab.url);
  tab.url = tab.backStack.pop();
  navigate(tab.url, false);
};
document.getElementById("forwardBtn").onclick = () => {
  const tab = currentTab();
  if (!tab?.forwardStack.length) return;
  tab.backStack.push(tab.url);
  tab.url = tab.forwardStack.pop();
  navigate(tab.url, false);
};
document.getElementById("bookmarkBtn").onclick = () => {
  const url = currentTab()?.url;
  if (!url || state.bookmarks.includes(url)) return;
  state.bookmarks.unshift(url);
  save();
  renderBookmarks();
};

viewer.addEventListener("load", () => {
  const tab = currentTab();
  if (!tab) return;
  let title = tab.url;
  try {
    title = viewer.contentDocument?.title || new URL(tab.url).hostname;
  } catch {
    title = new URL(tab.url).hostname;
  }
  tab.title = title.slice(0, 20);
  status.textContent = `Loaded: ${tab.url}`;
  renderTabs();
});

renderBookmarks();
renderHistory();
createTab(HOME);
