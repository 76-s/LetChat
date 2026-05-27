const configuredApiBase = window.LETCHAT_CONFIG?.apiBase?.replace(/\/$/, "") || "";
const apiBase = configuredApiBase || (window.location.origin.startsWith("file") ? "http://127.0.0.1:8000" : "");
const tokenStorageKey = "letchat.auth.token";
const voiceMaxDurationMs = 61_000;
const voiceMinDurationMs = 500;
const voiceRecorderTimesliceMs = 250;
const voicePlaybackSyncMs = 180;
const searchDebounceMs = 220;
const refreshIntervalMs = 7000;
const highlightDurationMs = 1600;

let authMode = "login";
let token = localStorage.getItem(tokenStorageKey);
let currentUser = null;
let friends = [];
let friendRequests = { incoming: [], outgoing: [] };
let messages = {};
let activeFriendId = null;
let selectedContactFriendId = null;
let activeView = "messages";
let mobileConversationOpen = false;
let mobileContactOpen = false;
let mobileSearchOpen = false;
let contactPanelMode = "requests";
let friendRequestsExpanded = false;
let contactsExpanded = false;
let lookedUpUser = null;
let selectedMessageFile = null;
let refreshTimer = null;
let isRefreshing = false;
let isSendingMessage = false;
let searchTimer = null;
let searchResults = { contacts: [], messages: [] };
let isSearching = false;
let pendingHighlightMessageId = null;
let voiceStartedAt = 0;
let voiceTimer = null;
let voiceStream = null;
let voiceRecorder = null;
let voiceChunks = [];
let voiceSessionId = 0;
let voiceAudioContext = null;
let voiceSource = null;
let voiceProcessor = null;
let voiceSilence = null;
let voiceSamples = [];
let voiceSampleRate = 44100;
let voicePendingBlob = null;
let voicePendingDuration = 0;
let voiceFinalizing = false;
let voiceFinalizePromise = null;
let playingVoice = null;
const voicePreloadCache = new Map();

const authScreen = document.querySelector("#authScreen");
const appShell = document.querySelector("#appShell");
const authForm = document.querySelector("#authForm");
const loginModeButton = document.querySelector("#loginModeButton");
const registerModeButton = document.querySelector("#registerModeButton");
const accountInput = document.querySelector("#accountInput");
const passwordInput = document.querySelector("#passwordInput");
const registerDisplayNameInput = document.querySelector("#registerDisplayNameInput");
const registerProfileIdInput = document.querySelector("#registerProfileIdInput");
const authHint = document.querySelector("#authHint");
const authSubmitButton = document.querySelector("#authSubmitButton");
const sidebarTitle = document.querySelector("#sidebarTitle");
const navButtons = document.querySelectorAll(".nav-button[data-view]");
const requestBadge = document.querySelector("#requestBadge");
const incomingRequestCount = document.querySelector("#incomingRequestCount");
const messagesView = document.querySelector("#messagesView");
const friendList = document.querySelector("#friendList");
const sidebarSearchInput = document.querySelector("#sidebarSearchInput");
const requestPanel = document.querySelector("#requestPanel");
const requestList = document.querySelector("#requestList");
const contactList = document.querySelector("#contactList");
const refreshRequestsButton = document.querySelector("#refreshRequestsButton");
const contactManagerButton = document.querySelector("#contactManagerButton");
const friendRequestsToggle = document.querySelector("#friendRequestsToggle");
const contactsToggle = document.querySelector("#contactsToggle");
const contactsGroupCount = document.querySelector("#contactsGroupCount");
const momentsView = document.querySelector("#momentsView");
const profileView = document.querySelector("#profileView");
const contactsPanel = document.querySelector("#contactsPanel");
const contactCardAvatar = document.querySelector("#contactCardAvatar");
const contactCardName = document.querySelector("#contactCardName");
const contactCardMeta = document.querySelector("#contactCardMeta");
const contactInfoPrimaryLabel = document.querySelector("#contactInfoPrimaryLabel");
const contactInfoSecondaryLabel = document.querySelector("#contactInfoSecondaryLabel");
const contactInfoTertiaryLabel = document.querySelector("#contactInfoTertiaryLabel");
const contactCardPrimary = document.querySelector("#contactCardPrimary");
const contactCardSecondary = document.querySelector("#contactCardSecondary");
const contactCardTertiary = document.querySelector("#contactCardTertiary");
const contactMessageButton = document.querySelector("#contactMessageButton");
const editFriendNoteButton = document.querySelector("#editFriendNoteButton");
const momentsPanel = document.querySelector("#momentsPanel");
const momentsName = document.querySelector("#momentsName");
const momentsAvatar = document.querySelector("#momentsAvatar");
const messageList = document.querySelector("#messageList");
const attachmentPreview = document.querySelector("#attachmentPreview");
const messageForm = document.querySelector("#messageForm");
const messageFileInput = document.querySelector("#messageFileInput");
const attachButton = document.querySelector("#attachButton");
const voiceButton = document.querySelector("#voiceButton");
const sendButton = messageForm.querySelector(".send-button");
const messageInput = document.querySelector("#messageInput");
const voiceRecorderPanel = document.querySelector("#voiceRecorderPanel");
const cancelVoiceButton = document.querySelector("#cancelVoiceButton");
const sendVoiceButton = document.querySelector("#sendVoiceButton");
const voiceDuration = document.querySelector("#voiceDuration");
const activeAvatar = document.querySelector("#activeAvatar");
const activeName = document.querySelector("#activeName");
const activeStatus = document.querySelector("#activeStatus");
const profileButton = document.querySelector("#profileButton");
const myAvatar = document.querySelector("#myAvatar");
const logoutButton = document.querySelector("#logoutButton");
const friendDialog = document.querySelector("#friendDialog");
const newFriendButton = document.querySelector("#newFriendButton");
const closeDialogButton = document.querySelector("#closeDialogButton");
const cancelDialogButton = document.querySelector("#cancelDialogButton");
const friendForm = document.querySelector("#friendForm");
const friendProfileIdInput = document.querySelector("#friendProfileIdInput");
const friendIdHint = document.querySelector("#friendIdHint");
const friendLookupCard = document.querySelector("#friendLookupCard");
const lookupFriendButton = document.querySelector("#lookupFriendButton");
const friendNoteInput = document.querySelector("#friendNoteInput");
const profileDialog = document.querySelector("#profileDialog");
const profileForm = document.querySelector("#profileForm");
const closeProfileDialogButton = document.querySelector("#closeProfileDialogButton");
const cancelProfileDialogButton = document.querySelector("#cancelProfileDialogButton");
const profilePreviewAvatar = document.querySelector("#profilePreviewAvatar");
const profilePreviewName = document.querySelector("#profilePreviewName");
const copyProfileIdButton = document.querySelector("#copyProfileIdButton");
const avatarInput = document.querySelector("#avatarInput");
const avatarFileName = document.querySelector("#avatarFileName");
const avatarHint = document.querySelector("#avatarHint");
const profileNameInput = document.querySelector("#profileNameInput");
const profileIdInput = document.querySelector("#profileIdInput");
const profileStatusInput = document.querySelector("#profileStatusInput");
const profileHint = document.querySelector("#profileHint");
const friendCardDialog = document.querySelector("#friendCardDialog");
const closeFriendCardButton = document.querySelector("#closeFriendCardButton");
const cardAvatar = document.querySelector("#cardAvatar");
const cardName = document.querySelector("#cardName");
const cardProfileId = document.querySelector("#cardProfileId");
const cardStatus = document.querySelector("#cardStatus");
const cardNote = document.querySelector("#cardNote");
const friendNoteDialog = document.querySelector("#friendNoteDialog");
const friendNoteForm = document.querySelector("#friendNoteForm");
const closeFriendNoteDialogButton = document.querySelector("#closeFriendNoteDialogButton");
const cancelFriendNoteDialogButton = document.querySelector("#cancelFriendNoteDialogButton");
const friendNoteEditInput = document.querySelector("#friendNoteEditInput");
const friendNoteHint = document.querySelector("#friendNoteHint");
const selfCardDialog = document.querySelector("#selfCardDialog");
const closeSelfCardButton = document.querySelector("#closeSelfCardButton");
const selfCardAvatar = document.querySelector("#selfCardAvatar");
const selfCardName = document.querySelector("#selfCardName");
const selfCardProfileId = document.querySelector("#selfCardProfileId");
const selfCardStatus = document.querySelector("#selfCardStatus");
const selfCardMessageButton = document.querySelector("#selfCardMessageButton");
const selfCardEditButton = document.querySelector("#selfCardEditButton");
const selfCardLogoutButton = document.querySelector("#selfCardLogoutButton");
const imagePreviewDialog = document.querySelector("#imagePreviewDialog");
const previewImage = document.querySelector("#previewImage");
const closeImagePreviewButton = document.querySelector("#closeImagePreviewButton");
const mobileSearchButton = document.querySelector("#mobileSearchButton");
const mobileChatBackButton = document.querySelector("#mobileChatBackButton");
const mobileContactBackButton = document.querySelector("#mobileContactBackButton");

async function api(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${apiBase}${path}`, {
    ...options,
    headers,
  });

  const isJson = response.headers.get("content-type")?.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    throw new Error(payload?.detail || "请求失败");
  }

  return payload;
}

function normalizeAccountName(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 20);
}

function normalizeProfileId(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 20);
}

function isValidAccountName(value) {
  return /^[a-z0-9][a-z0-9_-]{2,19}$/.test(value);
}

function isValidProfileId(value) {
  return /^[a-z0-9][a-z0-9_-]{3,19}$/.test(value);
}

function getInitial(name) {
  return name.trim().slice(0, 1).toUpperCase() || "L";
}

function mediaSrc(url) {
  if (/^(blob:|data:|https?:)/.test(url || "")) {
    return url;
  }
  return url ? `${apiBase}${url}` : "";
}

function setAvatarElement(element, user, fallbackName = "L") {
  const name = user?.display_name || fallbackName;
  element.style.backgroundImage = "";
  element.classList.remove("has-image");
  if (user?.avatar_url) {
    element.textContent = "";
    element.style.backgroundImage = `url("${mediaSrc(user.avatar_url)}")`;
    element.classList.add("has-image");
    return;
  }
  element.textContent = getInitial(name);
}

function avatarHtml(user, className = "avatar") {
  if (user?.avatar_url) {
    return `<span class="${className} has-image" style="background-image:url('${mediaSrc(user.avatar_url)}')" aria-hidden="true"></span>`;
  }
  return `<span class="${className}" aria-hidden="true">${getInitial(user?.display_name || "L")}</span>`;
}

function selfPeer() {
  if (!currentUser) {
    return null;
  }
  return {
    id: currentUser.id,
    profile_id: currentUser.profile_id,
    display_name: currentUser.display_name,
    status: currentUser.status || "在线",
    avatar_url: currentUser.avatar_url,
    note: "",
    is_self: true,
  };
}

function getPeerById(peerId) {
  if (peerId === currentUser?.id) {
    return selfPeer();
  }
  return friends.find((friend) => friend.id === peerId) ?? null;
}

function formatTime(timestamp) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatCount(value) {
  return value > 99 ? "99+" : String(value);
}

function getSearchQuery() {
  return sidebarSearchInput.value.trim().toLowerCase();
}

function messagePreview(message, fallback) {
  if (!message) {
    return fallback;
  }
  if (message.attachment_type?.startsWith("audio/")) {
    const duration = voiceDurationMs(message);
    return duration ? `语音消息 ${formatDuration(duration)}` : "语音消息";
  }
  if (message.body) {
    return message.body.replace(/\s+/g, " ").trim();
  }
  return message.attachment_type === "image/gif" ? "动图" : "图片";
}

function friendMatchesSearch(friend, query) {
  if (!query) {
    return true;
  }
  const cachedMessages = messages[friend.id] ?? [];
  const messageText = cachedMessages
    .map((message) => `${message.body || ""} ${message.attachment_name || ""} ${message.attachment_url ? messagePreview(message, "") : ""}`)
    .join(" ");
  const text = `${friend.display_name} ${friend.note ?? ""} ${friend.profile_id} ${messageText}`.toLowerCase();
  return text.includes(query);
}

function requestMatchesSearch(request, query) {
  if (!query) {
    return true;
  }
  const text = `${request.user.display_name} ${request.user.profile_id} ${request.note ?? ""}`.toLowerCase();
  return text.includes(query);
}

function messageSnippet(message, query) {
  const text = message.body || message.attachment_name || messagePreview(message, "图片");
  if (!query || !text) {
    return text || "";
  }
  const lowerText = text.toLowerCase();
  const index = lowerText.indexOf(query.toLowerCase());
  if (index < 0) {
    return text;
  }
  const start = Math.max(0, index - 12);
  const end = Math.min(text.length, index + query.length + 18);
  return `${start > 0 ? "..." : ""}${text.slice(start, end)}${end < text.length ? "..." : ""}`;
}

function setAuthError(message) {
  authHint.textContent = message;
  authHint.classList.add("error");
}

function setAuthMode(nextMode) {
  authMode = nextMode;
  authForm.reset();
  renderAuth();
}

function renderAuth() {
  const isRegister = authMode === "register";
  authForm.classList.toggle("register-mode", isRegister);
  loginModeButton.classList.toggle("active", !isRegister);
  registerModeButton.classList.toggle("active", isRegister);
  authSubmitButton.textContent = isRegister ? "创建账号" : "登录";
  authHint.textContent = isRegister ? "创建后将自动进入聊天。" : "登录后进入聊天。";
  authHint.classList.remove("error");
  passwordInput.autocomplete = isRegister ? "new-password" : "current-password";
}

function showAuthScreen() {
  stopPolling();
  appShell.classList.add("is-hidden");
  authScreen.classList.remove("is-hidden");
  renderAuth();
  accountInput.focus();
}

function showApp() {
  authScreen.classList.add("is-hidden");
  appShell.classList.remove("is-hidden");
  render();
  startPolling();
}

function setActiveView(nextView) {
  activeView = nextView;
  mobileConversationOpen = false;
  mobileContactOpen = false;
  mobileSearchOpen = false;
  renderNavigation();
}

function renderNavigation() {
  const titles = {
    messages: "消息",
    requests: "好友",
    moments: "朋友圈",
    profile: "个人名片",
  };
  const incomingCount = friendRequests.incoming?.length ?? 0;
  appShell.dataset.view = activeView;
  appShell.classList.toggle("mobile-conversation-open", activeView === "messages" && mobileConversationOpen);
  appShell.classList.toggle("mobile-contact-open", activeView === "requests" && mobileContactOpen);
  appShell.classList.toggle("mobile-search-open", mobileSearchOpen);
  mobileSearchButton.setAttribute("aria-expanded", String(mobileSearchOpen));
  sidebarTitle.textContent = titles[activeView] ?? "消息";
  requestBadge.textContent = incomingCount > 0 ? formatCount(incomingCount) : "";
  requestBadge.classList.toggle("is-hidden", incomingCount === 0);
  messagesView.classList.toggle("active", activeView === "messages");
  requestPanel.classList.toggle("active", activeView === "requests");
  momentsView.classList.toggle("active", activeView === "moments");
  profileView.classList.toggle("active", activeView === "profile");
  contactsPanel.classList.toggle("is-hidden", activeView !== "requests");
  momentsPanel.classList.toggle("is-hidden", activeView !== "moments");
  newFriendButton.classList.toggle("is-hidden", !["messages", "requests"].includes(activeView));
  navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === activeView);
  });
  profileButton.classList.toggle("active", activeView === "profile");
}

function renderProfile() {
  const displayName = currentUser?.display_name || "我";
  setAvatarElement(myAvatar, currentUser, displayName);
  setAvatarElement(momentsAvatar, currentUser, displayName);
  momentsName.textContent = displayName;
  setAvatarElement(selfCardAvatar, currentUser, displayName);
  selfCardName.textContent = displayName;
  selfCardProfileId.textContent = currentUser?.profile_id ?? "";
  selfCardStatus.textContent = currentUser?.status || "在线";
}

function renderContactPanel() {
  const incomingCount = friendRequests.incoming?.length ?? 0;
  const selectedFriend = friends.find((friend) => friend.id === selectedContactFriendId) ?? null;
  const isManager = contactPanelMode === "manager";
  const isFriend = contactPanelMode === "friend" && selectedFriend;
  contactManagerButton.classList.toggle("active", isManager);
  friendRequestsToggle.classList.toggle("active", contactPanelMode === "requests");
  contactsToggle.classList.toggle("active", Boolean(isFriend));
  contactMessageButton.classList.toggle("is-hidden", !isFriend);
  editFriendNoteButton.classList.toggle("is-hidden", !isFriend);

  if (isManager) {
    contactCardAvatar.style.backgroundImage = "";
    contactCardAvatar.classList.remove("has-image");
    contactCardAvatar.textContent = "管";
    contactCardName.textContent = "通讯录管理";
    contactCardMeta.textContent = "朋友权限与标签";
    contactInfoPrimaryLabel.textContent = "朋友权限";
    contactInfoSecondaryLabel.textContent = "标签";
    contactInfoTertiaryLabel.textContent = "说明";
    contactCardPrimary.textContent = "默认允许聊天与查看基础资料";
    contactCardSecondary.textContent = "暂未创建标签";
    contactCardTertiary.textContent = "后续可在这里批量管理备注、标签和权限。";
    return;
  }

  if (isFriend) {
    setAvatarElement(contactCardAvatar, selectedFriend, selectedFriend.display_name);
    contactCardName.textContent = selectedFriend.display_name;
    contactCardMeta.textContent = selectedFriend.note ? `备注：${selectedFriend.note}` : selectedFriend.status || "在线";
    contactInfoPrimaryLabel.textContent = "备注";
    contactInfoSecondaryLabel.textContent = "状态";
    contactInfoTertiaryLabel.textContent = "个人 ID";
    contactCardPrimary.textContent = selectedFriend.note || "无";
    contactCardSecondary.textContent = selectedFriend.status || "在线";
    contactCardTertiary.textContent = `@${selectedFriend.profile_id}`;
    return;
  }

  contactCardAvatar.style.backgroundImage = "";
  contactCardAvatar.classList.remove("has-image");
  contactCardAvatar.textContent = "友";
  contactCardName.textContent = "新的朋友";
  contactCardMeta.textContent = "查看和处理好友申请";
  contactInfoPrimaryLabel.textContent = "待处理";
  contactInfoSecondaryLabel.textContent = "说明";
  contactInfoTertiaryLabel.textContent = "状态";
  contactCardPrimary.textContent = incomingCount > 0 ? `${incomingCount} 个好友申请` : "暂无待处理申请";
  contactCardSecondary.textContent = "通过个人 ID 添加好友，对方同意后才会建立双方会话。";
  contactCardTertiary.textContent = friendRequests.outgoing?.length ? `${friendRequests.outgoing.length} 个申请等待对方同意` : "通讯录已同步";
}

function getLastMessage(friendId) {
  return messages[friendId]?.at(-1) ?? null;
}

async function openConversation(peerId, options = {}) {
  activeFriendId = peerId;
  activeView = "messages";
  mobileConversationOpen = true;
  mobileContactOpen = false;
  mobileSearchOpen = false;
  if (options.highlightMessageId) {
    pendingHighlightMessageId = options.highlightMessageId;
  }
  render();
  try {
    await loadMessages(peerId);
  } finally {
    render();
    messageInput.focus();
  }
}

function renderRequests() {
  const incoming = friendRequests.incoming ?? [];
  const outgoing = friendRequests.outgoing ?? [];
  const query = getSearchQuery();
  const visibleIncoming = incoming.filter((request) => requestMatchesSearch(request, query));
  const visibleOutgoing = outgoing.filter((request) => requestMatchesSearch(request, query));
  const incomingCount = incoming.length;
  const showList = friendRequestsExpanded || Boolean(query);
  requestPanel.classList.toggle("is-muted", incoming.length + outgoing.length === 0);
  friendRequestsToggle.classList.toggle("expanded", showList);
  friendRequestsToggle.setAttribute("aria-expanded", String(showList));
  incomingRequestCount.textContent = incomingCount > 0 ? formatCount(incomingCount) : "";
  incomingRequestCount.classList.toggle("is-hidden", incomingCount === 0);
  requestList.classList.toggle("is-collapsed", !showList);
  requestList.innerHTML = "";

  if (!showList) {
    return;
  }

  if (visibleIncoming.length + visibleOutgoing.length === 0) {
    requestList.innerHTML = `<p class="request-empty">暂无好友申请</p>`;
    return;
  }

  visibleIncoming.forEach((request) => {
    const item = document.createElement("article");
    item.className = "request-item";
    item.innerHTML = `
      ${avatarHtml(request.user, "avatar small")}
      <div class="request-copy">
        <strong>${escapeHtml(request.user.display_name)}</strong>
        <span>@${escapeHtml(request.user.profile_id)}${request.note ? ` · ${escapeHtml(request.note)}` : ""}</span>
      </div>
      <div class="request-actions">
        <button class="mini-button" data-action="accept" data-id="${request.id}" type="button">同意</button>
        <button class="mini-button quiet" data-action="decline" data-id="${request.id}" type="button">拒绝</button>
      </div>
    `;
    requestList.append(item);
  });

  visibleOutgoing.forEach((request) => {
    const item = document.createElement("article");
    item.className = "request-item";
    item.innerHTML = `
      ${avatarHtml(request.user, "avatar small")}
      <div class="request-copy">
        <strong>${escapeHtml(request.user.display_name)}</strong>
        <span>等待对方同意 · @${escapeHtml(request.user.profile_id)}</span>
      </div>
    `;
    requestList.append(item);
  });
}

function renderContactsList() {
  const query = getSearchQuery();
  const showList = contactsExpanded || Boolean(query);
  const sortedFriends = [...friends].sort((a, b) => a.display_name.localeCompare(b.display_name, "zh-CN"));
  const visibleFriends = sortedFriends.filter((friend) => friendMatchesSearch(friend, query));
  contactsToggle.classList.toggle("expanded", showList);
  contactsToggle.setAttribute("aria-expanded", String(showList));
  contactsGroupCount.textContent = String(friends.length);
  contactList.classList.toggle("is-collapsed", !showList);
  contactList.innerHTML = "";

  if (!showList) {
    return;
  }

  if (visibleFriends.length === 0) {
    const empty = document.createElement("div");
    empty.className = "contact-empty";
    empty.textContent = query ? "没有匹配联系人" : "暂无联系人";
    contactList.append(empty);
    return;
  }

  visibleFriends.forEach((friend) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = `contact-person${contactPanelMode === "friend" && friend.id === selectedContactFriendId ? " active" : ""}`;
    item.innerHTML = `
      ${avatarHtml(friend, "avatar small")}
      <span>
        <strong>${escapeHtml(friend.display_name)}</strong>
        <em>${escapeHtml(friend.note || friend.status || "在线")}</em>
      </span>
    `;
    item.addEventListener("click", () => {
      selectedContactFriendId = friend.id;
      contactPanelMode = "friend";
      mobileContactOpen = true;
      render();
    });
    item.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      openFriendCard(friend);
    });
    contactList.append(item);
  });
}

function renderSearchResults(query) {
  friendList.innerHTML = "";

  if (isSearching) {
    const loading = document.createElement("div");
    loading.className = "empty-state compact";
    loading.textContent = "搜索中";
    friendList.append(loading);
    return;
  }

  if (searchResults.contacts.length === 0 && searchResults.messages.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state compact";
    empty.textContent = "没有找到相关联系人或消息";
    friendList.append(empty);
    return;
  }

  if (searchResults.contacts.length > 0) {
    const group = document.createElement("section");
    group.className = "search-group";
    group.innerHTML = `<h3>联系人</h3>`;
    searchResults.contacts.forEach((contact) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "search-result";
      item.innerHTML = `
        ${avatarHtml(contact, "avatar small")}
        <span>
          <strong>${escapeHtml(contact.display_name)}</strong>
          <em>${escapeHtml(contact.note || contact.status || "在线")}</em>
        </span>
      `;
      item.addEventListener("click", async () => {
        await openConversation(contact.id);
      });
      group.append(item);
    });
    friendList.append(group);
  }

  if (searchResults.messages.length > 0) {
    const group = document.createElement("section");
    group.className = "search-group";
    group.innerHTML = `<h3>消息</h3>`;
    searchResults.messages.forEach((result) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = "search-result message-search-result";
      item.innerHTML = `
        ${avatarHtml(result.peer, "avatar small")}
        <span>
          <strong>${escapeHtml(result.peer.display_name)}</strong>
          <em>${escapeHtml(messageSnippet(result.message, query))}</em>
        </span>
        <time>${formatTime(result.message.created_at)}</time>
      `;
      item.addEventListener("click", async () => {
        await openConversation(result.peer.id, { highlightMessageId: result.message.id });
      });
      group.append(item);
    });
    friendList.append(group);
  }
}

function renderFriends() {
  const query = getSearchQuery();
  if (query) {
    renderSearchResults(query);
    return;
  }
  const self = selfPeer();
  const peers = self ? [self, ...friends] : friends;
  const filtered = peers.filter((friend) => friendMatchesSearch(friend, query));

  friendList.innerHTML = "";

  filtered.forEach((friend) => {
    const lastMessage = getLastMessage(friend.id);
    const item = document.createElement("button");
    item.type = "button";
    item.className = `friend-item${friend.id === activeFriendId ? " active" : ""}`;
    item.setAttribute("aria-label", `打开与 ${friend.display_name} 的聊天`);
    item.innerHTML = `
        ${avatarHtml(friend)}
        <span class="friend-meta">
          <strong>${escapeHtml(friend.display_name)}</strong>
        <span>${escapeHtml(messagePreview(lastMessage, friend.note || friend.status || "暂无消息"))}</span>
      </span>
      <span class="friend-time">${lastMessage ? formatTime(lastMessage.created_at) : ""}</span>
    `;
    item.addEventListener("click", async () => {
      await openConversation(friend.id);
    });
    item.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      openFriendCard(friend);
    });
    friendList.append(item);
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "没有匹配好友";
    friendList.append(empty);
  }
}

function renderMessages() {
  const friend = getPeerById(activeFriendId);
  const activeMessages = friend ? messages[friend.id] ?? [] : [];

  setAvatarElement(activeAvatar, friend, friend?.display_name || "L");
  activeName.textContent = friend?.display_name ?? "选择一位好友";
  activeStatus.textContent = friend ? (friend.note ? `备注：${friend.note}` : friend.status || "在线") : "服务器会话";
  messageInput.disabled = !friend;
  attachButton.disabled = !friend;
  voiceButton.disabled = !friend || isSendingMessage;
  sendButton.disabled = !friend || isSendingMessage;
  sendButton.textContent = isSendingMessage ? "发送中" : "发送";
  messageList.innerHTML = "";

  if (!friend) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "从左侧选择好友";
    messageList.append(empty);
    return;
  }

  if (activeMessages.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "开始新的对话";
    messageList.append(empty);
    return;
  }

  activeMessages.forEach((message) => {
    const row = document.createElement("div");
    const isAudio = message.attachment_type?.startsWith("audio/");
    const attachmentSrc = mediaSrc(message.attachment_url);
    if (isAudio) {
      preloadVoiceMessage(attachmentSrc);
    }
    const bubbleClass = `bubble${message.attachment_url && !isAudio ? " attachment-bubble" : ""}${isAudio ? " voice-bubble" : ""}${message.pending ? " pending" : ""}${message.failed ? " failed" : ""}`;
    const media = isAudio
      ? `<button class="voice-message" type="button" data-src="${escapeHtml(attachmentSrc)}" data-message-id="${escapeHtml(message.id)}" aria-label="播放语音"><span class="voice-message-icon" aria-hidden="true"></span><span class="voice-message-wave" aria-hidden="true"><i></i><i></i><i></i><i></i></span><strong>${voiceDurationMs(message) ? formatDuration(voiceDurationMs(message)) : "语音"}</strong></button>`
      : message.attachment_url
        ? `<button class="attachment-open" type="button" data-src="${escapeHtml(attachmentSrc)}" aria-label="放大预览图片"><img class="message-attachment" src="${attachmentSrc}" alt="${escapeHtml(message.attachment_name || "图片")}"></button>`
        : "";
    const body = message.body && !isAudio ? `<div class="message-body">${escapeHtml(message.body)}</div>` : "";
    const state = message.pending ? `<span class="message-state">发送中</span>` : message.failed ? `<span class="message-state">发送失败</span>` : "";
    const failure = message.failed ? `<span class="message-error" title="发送失败" aria-label="发送失败">!</span>` : "";
    row.className = `message-row${message.sender_id === currentUser.id ? " mine" : ""}`;
    row.dataset.messageId = message.id;
    row.innerHTML = `
      ${failure}
      <div class="${bubbleClass}">
        ${media}
        ${body}
        ${state}
        <span class="message-time">${formatTime(message.created_at)}</span>
      </div>
    `;
    messageList.append(row);
  });

  if (pendingHighlightMessageId) {
    const target = messageList.querySelector(`[data-message-id="${CSS.escape(pendingHighlightMessageId)}"]`);
    if (target) {
      target.scrollIntoView({ block: "center" });
      target.classList.add("highlight");
      window.setTimeout(() => target.classList.remove("highlight"), highlightDurationMs);
    } else {
      messageList.scrollTop = messageList.scrollHeight;
    }
    pendingHighlightMessageId = null;
    return;
  }

  messageList.scrollTop = messageList.scrollHeight;
}

function renderAttachmentPreview() {
  if (!selectedMessageFile) {
    attachmentPreview.classList.add("is-hidden");
    attachmentPreview.innerHTML = "";
    return;
  }

  attachmentPreview.classList.remove("is-hidden");
  attachmentPreview.innerHTML = `
    <span>${escapeHtml(selectedMessageFile.name)}</span>
    <button class="mini-button quiet" id="removeAttachmentButton" type="button">移除</button>
  `;
  document.querySelector("#removeAttachmentButton").addEventListener("click", () => {
    selectedMessageFile = null;
    messageFileInput.value = "";
    renderAttachmentPreview();
  });
}

function render() {
  renderNavigation();
  renderProfile();
  renderContactPanel();
  renderRequests();
  renderContactsList();
  renderFriends();
  renderMessages();
  renderAttachmentPreview();
}

async function loadFriends() {
  const payload = await api("/api/friends");
  friends = payload.friends;
  if (activeFriendId !== currentUser?.id && !friends.some((friend) => friend.id === activeFriendId)) {
    activeFriendId = friends[0]?.id ?? null;
  }
  if (!friends.some((friend) => friend.id === selectedContactFriendId)) {
    selectedContactFriendId = null;
    if (contactPanelMode === "friend") {
      contactPanelMode = "requests";
    }
  }
}

async function loadFriendRequests() {
  friendRequests = await api("/api/friend-requests");
}

async function loadMessages(friendId) {
  if (!friendId) {
    return;
  }
  const payload = await api(`/api/messages/${friendId}`);
  const localMessages = (messages[friendId] ?? []).filter((message) => message.pending || message.failed);
  messages[friendId] = [...payload.messages, ...localMessages];
}

async function loadSearchResults(query) {
  if (!query) {
    searchResults = { contacts: [], messages: [] };
    isSearching = false;
    render();
    return;
  }
  const requestId = Date.now();
  loadSearchResults.latestRequestId = requestId;
  isSearching = true;
  render();
  try {
    const payload = await api(`/api/search?q=${encodeURIComponent(query)}`);
    if (loadSearchResults.latestRequestId !== requestId) {
      return;
    }
    searchResults = payload;
  } catch {
    if (loadSearchResults.latestRequestId === requestId) {
      searchResults = { contacts: [], messages: [] };
    }
  } finally {
    if (loadSearchResults.latestRequestId === requestId) {
      isSearching = false;
      render();
    }
  }
}

function scheduleSearch() {
  const query = getSearchQuery();
  window.clearTimeout(searchTimer);
  if (!query) {
    searchResults = { contacts: [], messages: [] };
    isSearching = false;
    render();
    return;
  }
  isSearching = true;
  render();
  searchTimer = window.setTimeout(() => loadSearchResults(query), searchDebounceMs);
}

async function loadAppData({ includeMe = true, includeMessages = true } = {}) {
  const payload = await api("/api/bootstrap");
  if (includeMe || payload.user) {
    currentUser = payload.user;
  }
  friends = payload.friends;
  friendRequests = payload.friend_requests;
  if (activeFriendId !== currentUser?.id && !friends.some((friend) => friend.id === activeFriendId)) {
    activeFriendId = friends[0]?.id ?? null;
  }
  if (!friends.some((friend) => friend.id === selectedContactFriendId)) {
    selectedContactFriendId = null;
    if (contactPanelMode === "friend") {
      contactPanelMode = "requests";
    }
  }
  if (includeMessages && activeFriendId) {
    await loadMessages(activeFriendId);
  }
}

async function warmActiveMessages() {
  if (!activeFriendId) {
    return;
  }
  try {
    await loadMessages(activeFriendId);
    render();
  } catch {
    // 首屏优先显示，历史消息失败时交给下一次轮询重试。
  }
}

async function openSelfConversation() {
  if (!currentUser) {
    return;
  }
  selfCardDialog.close();
  await openConversation(currentUser.id);
}

async function refreshQuietly() {
  if (!token || isRefreshing) {
    return;
  }
  isRefreshing = true;
  try {
    await Promise.all([loadFriends(), loadFriendRequests()]);
    if (activeFriendId) {
      await loadMessages(activeFriendId);
    }
    render();
  } catch {
    // Keep the current UI stable; explicit actions still surface errors.
  } finally {
    isRefreshing = false;
  }
}

function startPolling() {
  stopPolling();
  refreshTimer = window.setInterval(refreshQuietly, refreshIntervalMs);
}

function stopPolling() {
  if (refreshTimer) {
    window.clearInterval(refreshTimer);
    refreshTimer = null;
  }
}

function renderLookupCard(user, isSelf = false) {
  lookedUpUser = user;
  friendLookupCard.classList.remove("is-hidden");
  friendLookupCard.innerHTML = `
    ${avatarHtml(user, "avatar small")}
    <div>
      <strong>${escapeHtml(user.display_name)}</strong>
      <span>@${escapeHtml(user.profile_id)}${isSelf ? " · 这是你自己" : ""}</span>
    </div>
  `;
}

function resetLookupCard() {
  lookedUpUser = null;
  friendLookupCard.classList.add("is-hidden");
  friendLookupCard.innerHTML = "";
}

function openFriendDialog() {
  friendForm.reset();
  friendProfileIdInput.value = "";
  friendIdHint.textContent = "先查找用户，再发送好友申请。";
  friendIdHint.classList.remove("error");
  resetLookupCard();
  friendDialog.showModal();
  friendProfileIdInput.focus();
}

function closeFriendDialog() {
  friendDialog.close();
}

function openProfileDialog() {
  profileForm.reset();
  profileHint.textContent = "别人可以通过这个 ID 添加你。";
  profileHint.classList.remove("error");
  avatarHint.textContent = "支持 PNG、JPG、WebP、GIF，最大 2MB。";
  avatarHint.classList.remove("error");
  avatarInput.value = "";
  avatarFileName.textContent = "未选择文件";
  profileNameInput.value = currentUser.display_name;
  profileIdInput.value = currentUser.profile_id;
  profileStatusInput.value = currentUser.status ?? "";
  setAvatarElement(profilePreviewAvatar, currentUser, currentUser.display_name);
  profilePreviewName.textContent = `${currentUser.display_name} · @${currentUser.profile_id}`;
  copyProfileIdButton.textContent = "复制 ID";
  profileDialog.showModal();
  profileNameInput.focus();
}

function closeProfileDialog() {
  profileDialog.close();
}

function openSelfCardDialog() {
  renderProfile();
  selfCardDialog.showModal();
}

function openFriendCard(friend) {
  setAvatarElement(cardAvatar, friend, friend.display_name);
  cardName.textContent = friend.display_name;
  cardProfileId.textContent = friend.note ? `备注：${friend.note}` : friend.status || "在线";
  cardStatus.textContent = friend.status || "在线";
  cardNote.textContent = friend.note || "无";
  friendCardDialog.showModal();
}

function openFriendNoteDialog() {
  const friend = friends.find((item) => item.id === selectedContactFriendId);
  if (!friend) {
    return;
  }
  friendNoteForm.reset();
  friendNoteEditInput.value = friend.note || "";
  friendNoteHint.textContent = "备注只会显示在你的通讯录中。";
  friendNoteHint.classList.remove("error");
  friendNoteDialog.showModal();
  friendNoteEditInput.focus();
}

function openImagePreview(src) {
  previewImage.src = src;
  imagePreviewDialog.showModal();
}

function closeImagePreview() {
  imagePreviewDialog.close();
  previewImage.removeAttribute("src");
}

function stopPlayingVoice() {
  if (!playingVoice) {
    return;
  }
  const current = playingVoice;
  playingVoice = null;
  try {
    if (current.syncTimer) {
      window.clearInterval(current.syncTimer);
    }
    current.audio?.pause();
    if (current.cached) {
      current.audio.currentTime = 0;
    } else {
      current.audio?.removeAttribute("src");
      current.audio?.load();
    }
  } catch {
    // Voice may already have stopped.
  }
  current.button?.classList.remove("loading");
  current.button?.classList.remove("playing");
}

async function playVoiceMessage(button) {
  const src = button.dataset.src;
  if (!src) {
    return;
  }
  if (playingVoice?.button === button) {
    stopPlayingVoice();
    return;
  }
  stopPlayingVoice();
  button.classList.add("loading");
  const cachedAudio = voicePreloadCache.get(src);
  const audio = cachedAudio || new Audio(src);
  audio.preload = "auto";
  if (cachedAudio) {
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Metadata may not be ready yet; play() will start from the beginning.
    }
  }
  const playback = { button, audio, cached: Boolean(cachedAudio), started: false, syncTimer: null };
  playingVoice = playback;
  const finish = () => {
    if (playingVoice === playback) {
      stopPlayingVoice();
    }
  };
  const markPlaying = () => {
    if (playingVoice === playback) {
      playback.started = true;
      button.classList.remove("loading");
      button.classList.add("playing");
      if (!playback.syncTimer) {
        playback.syncTimer = window.setInterval(() => {
          if (playingVoice !== playback) {
            window.clearInterval(playback.syncTimer);
            playback.syncTimer = null;
            return;
          }
          if (audio.ended || (audio.paused && playback.started)) {
            finish();
          }
        }, voicePlaybackSyncMs);
      }
    }
  };
  const markWaiting = () => {
    if (playingVoice !== playback) {
      return;
    }
    if (playback.started) {
      return;
    }
    button.classList.add("loading");
    button.classList.remove("playing");
  };
  audio.addEventListener("ended", finish, { once: true });
  audio.addEventListener("error", finish, { once: true });
  audio.addEventListener("playing", markPlaying);
  audio.addEventListener("waiting", markWaiting);
  audio.addEventListener("stalled", markWaiting);
  try {
    await audio.play();
    if (audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      markPlaying();
    }
  } catch {
    finish();
  }
}

function clearComposer() {
  selectedMessageFile = null;
  messageFileInput.value = "";
  messageInput.value = "";
  messageInput.style.height = "";
  renderAttachmentPreview();
}

function formatDuration(ms) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function voiceBody(durationMs) {
  const duration = durationMs > 0 ? Math.max(1000, Math.round(durationMs)) : 0;
  return `__letchat_voice:${duration}`;
}

function voiceDurationMs(message) {
  const match = /^__letchat_voice:(\d+)$/.exec(message.body || "");
  return match ? Number(match[1]) : 0;
}

function preloadVoiceMessage(src) {
  if (!src || src.startsWith("blob:") || src.startsWith("data:") || voicePreloadCache.has(src)) {
    return;
  }
  const audio = new Audio(src);
  audio.preload = "auto";
  audio.load();
  voicePreloadCache.set(src, audio);
}

function getRecordingDuration() {
  return voiceStartedAt ? Date.now() - voiceStartedAt : 0;
}

function updateVoiceDuration() {
  const duration = Math.min(getRecordingDuration(), voiceMaxDurationMs);
  voiceDuration.textContent = formatDuration(duration);
  if (duration >= voiceMaxDurationMs) {
    finalizeVoiceRecording(true);
  }
}

function resetVoiceRecorder() {
  voiceSessionId += 1;
  if (voiceTimer) {
    window.clearInterval(voiceTimer);
    voiceTimer = null;
  }
  if (voiceRecorder?.state && voiceRecorder.state !== "inactive") {
    voiceRecorder.stop();
  }
  voiceProcessor?.disconnect();
  voiceSource?.disconnect();
  voiceSilence?.disconnect();
  voiceStream?.getTracks().forEach((track) => track.stop());
  voiceAudioContext?.close().catch(() => {});
  voiceStream = null;
  voiceRecorder = null;
  voiceChunks = [];
  voiceAudioContext = null;
  voiceSource = null;
  voiceProcessor = null;
  voiceSilence = null;
  voiceSamples = [];
  voicePendingBlob = null;
  voicePendingDuration = 0;
  voiceFinalizing = false;
  voiceFinalizePromise = null;
  voiceStartedAt = 0;
  voiceDuration.textContent = "00:00";
  voiceRecorderPanel.classList.add("is-hidden");
  voiceButton.classList.remove("recording");
  messageForm.classList.remove("is-recording");
}

function encodeWav(chunks, sampleRate) {
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const samples = new Float32Array(length);
  let offset = 0;
  chunks.forEach((chunk) => {
    samples.set(chunk, offset);
    offset += chunk.length;
  });

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeString = (position, value) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(position + index, value.charCodeAt(index));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let writeOffset = 44;
  for (let index = 0; index < samples.length; index += 1) {
    const sample = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(writeOffset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    writeOffset += 2;
  }

  return new Blob([view], { type: "audio/wav" });
}

async function startVoiceRecording() {
  const friend = getPeerById(activeFriendId);
  if (!friend || isSendingMessage || voiceRecorder || voiceAudioContext || voicePendingBlob) {
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    activeStatus.textContent = "当前浏览器不支持录音";
    return;
  }
  try {
    voiceStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (window.MediaRecorder) {
      const sessionId = voiceSessionId + 1;
      voiceSessionId = sessionId;
      const preferredType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";
      voiceChunks = [];
      voiceRecorder = new MediaRecorder(voiceStream, preferredType ? { mimeType: preferredType } : undefined);
      voiceRecorder.addEventListener("dataavailable", (event) => {
        if (voiceSessionId === sessionId && event.data.size > 0) {
          voiceChunks.push(event.data);
        }
      });
      voiceRecorder.start(voiceRecorderTimesliceMs);
    } else {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("AudioContext unsupported");
      }
      voiceAudioContext = new AudioContextClass();
      voiceSampleRate = voiceAudioContext.sampleRate;
      voiceSource = voiceAudioContext.createMediaStreamSource(voiceStream);
      voiceProcessor = voiceAudioContext.createScriptProcessor(4096, 1, 1);
      voiceSilence = voiceAudioContext.createGain();
      voiceSilence.gain.value = 0;
      voiceSamples = [];
      voiceProcessor.onaudioprocess = (event) => {
        voiceSamples.push(new Float32Array(event.inputBuffer.getChannelData(0)));
      };
      voiceSource.connect(voiceProcessor);
      voiceProcessor.connect(voiceSilence);
      voiceSilence.connect(voiceAudioContext.destination);
    }
    voiceStartedAt = Date.now();
    voiceRecorderPanel.classList.remove("is-hidden");
    voiceButton.classList.add("recording");
    messageForm.classList.add("is-recording");
    updateVoiceDuration();
    voiceTimer = window.setInterval(updateVoiceDuration, voiceRecorderTimesliceMs);
  } catch {
    resetVoiceRecorder();
    activeStatus.textContent = "无法访问麦克风";
  }
}

async function stopVoiceRecording() {
  if (!voiceRecorder && !voiceAudioContext) {
    return null;
  }
  if (voiceTimer) {
    window.clearInterval(voiceTimer);
    voiceTimer = null;
  }
  voiceButton.classList.remove("recording");
  messageForm.classList.remove("is-recording");
  let blob = null;
  if (voiceRecorder) {
    blob = await new Promise((resolve) => {
      const recorder = voiceRecorder;
      const chunks = voiceChunks;
      recorder.addEventListener(
        "stop",
        () => {
          const type = recorder.mimeType || chunks[0]?.type || "audio/webm";
          resolve(chunks.length ? new Blob(chunks, { type }) : null);
        },
        { once: true }
      );
      if (recorder.state === "inactive") {
        const type = recorder.mimeType || chunks[0]?.type || "audio/webm";
        resolve(chunks.length ? new Blob(chunks, { type }) : null);
      } else {
        recorder.requestData();
        recorder.stop();
      }
    });
  } else {
    voiceProcessor?.disconnect();
    voiceSource?.disconnect();
    voiceSilence?.disconnect();
    await voiceAudioContext.close().catch(() => {});
    blob = voiceSamples.length ? encodeWav(voiceSamples, voiceSampleRate) : null;
  }
  voiceStream?.getTracks().forEach((track) => track.stop());
  voiceStream = null;
  voiceRecorder = null;
  voiceChunks = [];
  voiceAudioContext = null;
  voiceSource = null;
  voiceProcessor = null;
  voiceSilence = null;
  voiceSamples = [];
  return blob;
}

async function finalizeVoiceRecording(limitReached = false) {
  if (voiceFinalizing) {
    return voiceFinalizePromise;
  }
  if (voicePendingBlob || (!voiceRecorder && !voiceAudioContext)) {
    return voicePendingBlob;
  }
  voiceFinalizing = true;
  const duration = Math.min(getRecordingDuration(), voiceMaxDurationMs);
  const sessionId = voiceSessionId;
  voiceFinalizePromise = (async () => {
    let blob = null;
    try {
      blob = await stopVoiceRecording();
      if (voiceSessionId !== sessionId) {
        return null;
      }
      voicePendingBlob = blob;
      voicePendingDuration = duration;
    } finally {
      voiceFinalizing = false;
      voiceFinalizePromise = null;
    }
    return blob;
  })();
  const blob = await voiceFinalizePromise;
  voiceDuration.textContent = formatDuration(duration);
  if (blob) {
    voiceRecorderPanel.classList.remove("is-hidden");
    messageForm.classList.add("is-recording");
  }
  if (limitReached) {
    activeStatus.textContent = "录音已到 61 秒，可发送或取消";
  }
  return blob;
}

function cancelVoiceRecording() {
  resetVoiceRecorder();
}

async function sendVoiceRecording() {
  let duration = voicePendingBlob ? voicePendingDuration : Math.min(getRecordingDuration(), voiceMaxDurationMs);
  const blob = voicePendingBlob || (await finalizeVoiceRecording(false));
  if (voicePendingDuration) {
    duration = voicePendingDuration;
  }
  voiceRecorderPanel.classList.add("is-hidden");
  if (!blob || duration < voiceMinDurationMs) {
    resetVoiceRecorder();
    activeStatus.textContent = "录音时间太短";
    return;
  }
  const isWav = blob.type === "audio/wav";
  const extension = isWav ? "wav" : "webm";
  const file = new File([blob], `voice-${Date.now()}.${extension}`, { type: blob.type || "audio/webm" });
  await sendOutgoingMessage(voiceBody(duration), file);
  resetVoiceRecorder();
}

async function copyProfileId() {
  try {
    await navigator.clipboard.writeText(currentUser.profile_id);
    copyProfileIdButton.textContent = "已复制";
  } catch {
    profileIdInput.select();
    copyProfileIdButton.textContent = "请手动复制";
  }
}

async function login(username, password) {
  const payload = await api("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  token = payload.token;
  localStorage.setItem(tokenStorageKey, token);
  currentUser = payload.user;
}

async function register(username, password) {
  const profileId = normalizeProfileId(registerProfileIdInput.value || username);
  const displayName = registerDisplayNameInput.value.trim() || username;
  registerProfileIdInput.value = profileId;

  if (!isValidProfileId(profileId)) {
    setAuthError("个人 ID 需要 4-20 位，可使用字母、数字、下划线或短横线。");
    registerProfileIdInput.focus();
    return false;
  }

  const payload = await api("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      username,
      password,
      display_name: displayName,
      profile_id: profileId,
    }),
  });
  token = payload.token;
  localStorage.setItem(tokenStorageKey, token);
  currentUser = payload.user;
  return true;
}

function logout() {
  token = null;
  currentUser = null;
  friends = [];
  friendRequests = { incoming: [], outgoing: [] };
  messages = {};
  activeFriendId = null;
  selectedContactFriendId = null;
  activeView = "messages";
  mobileConversationOpen = false;
  mobileContactOpen = false;
  mobileSearchOpen = false;
  contactPanelMode = "requests";
  searchResults = { contacts: [], messages: [] };
  isSearching = false;
  pendingHighlightMessageId = null;
  friendRequestsExpanded = false;
  contactsExpanded = false;
  sidebarSearchInput.value = "";
  localStorage.removeItem(tokenStorageKey);
  authForm.reset();
  showAuthScreen();
}

async function lookupFriend() {
  const profileId = normalizeProfileId(friendProfileIdInput.value);
  friendProfileIdInput.value = profileId;
  resetLookupCard();

  if (!isValidProfileId(profileId)) {
    friendIdHint.textContent = "ID 需要 4-20 位，可使用字母、数字、下划线或短横线。";
    friendIdHint.classList.add("error");
    friendProfileIdInput.focus();
    return null;
  }

  try {
    const payload = await api(`/api/users/by-profile/${profileId}`);
    renderLookupCard(payload.user, payload.is_self);
    friendIdHint.textContent = payload.is_self ? "这是你自己，不能发送好友申请。" : "已找到用户，可以发送好友申请。";
    friendIdHint.classList.toggle("error", payload.is_self);
    return payload.is_self ? null : payload.user;
  } catch (error) {
    friendIdHint.textContent = error.message;
    friendIdHint.classList.add("error");
    friendProfileIdInput.focus();
    return null;
  }
}

loginModeButton.addEventListener("click", () => setAuthMode("login"));
registerModeButton.addEventListener("click", () => setAuthMode("register"));
accountInput.addEventListener("input", () => {
  accountInput.value = normalizeAccountName(accountInput.value);
});
registerProfileIdInput.addEventListener("input", () => {
  registerProfileIdInput.value = normalizeProfileId(registerProfileIdInput.value);
});

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = normalizeAccountName(accountInput.value);
  const password = passwordInput.value;
  accountInput.value = username;

  if (!isValidAccountName(username)) {
    setAuthError("账号需要 3-20 位，可使用字母、数字、下划线或短横线。");
    accountInput.focus();
    return;
  }

  if (password.length < 6) {
    setAuthError("密码至少需要 6 位。");
    passwordInput.focus();
    return;
  }

  authSubmitButton.disabled = true;
  authSubmitButton.textContent = authMode === "register" ? "创建中" : "登录中";
  try {
    if (authMode === "register") {
      const created = await register(username, password);
      if (!created) {
        return;
      }
    } else {
      await login(username, password);
    }
    await loadAppData({ includeMe: false, includeMessages: false });
    showApp();
    warmActiveMessages();
  } catch (error) {
    setAuthError(error.message);
  } finally {
    authSubmitButton.disabled = false;
    authSubmitButton.textContent = authMode === "register" ? "创建账号" : "登录";
  }
});

logoutButton.addEventListener("click", logout);
profileButton.addEventListener("click", openSelfCardDialog);
profileButton.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  openProfileDialog();
});
navButtons.forEach((button) => {
  button.addEventListener("click", () => setActiveView(button.dataset.view));
});
mobileSearchButton.addEventListener("click", () => {
  mobileSearchOpen = !mobileSearchOpen;
  renderNavigation();
  if (mobileSearchOpen) {
    sidebarSearchInput.focus();
  }
});
mobileChatBackButton.addEventListener("click", () => {
  stopPlayingVoice();
  mobileConversationOpen = false;
  renderNavigation();
});
mobileContactBackButton.addEventListener("click", () => {
  mobileContactOpen = false;
  renderNavigation();
});
newFriendButton.addEventListener("click", openFriendDialog);
closeDialogButton.addEventListener("click", closeFriendDialog);
cancelDialogButton.addEventListener("click", closeFriendDialog);
closeProfileDialogButton.addEventListener("click", closeProfileDialog);
cancelProfileDialogButton.addEventListener("click", closeProfileDialog);
closeFriendCardButton.addEventListener("click", () => friendCardDialog.close());
closeSelfCardButton.addEventListener("click", () => selfCardDialog.close());
selfCardMessageButton.addEventListener("click", openSelfConversation);
selfCardEditButton.addEventListener("click", () => {
  selfCardDialog.close();
  openProfileDialog();
});
selfCardLogoutButton.addEventListener("click", () => {
  selfCardDialog.close();
  logout();
});
closeFriendNoteDialogButton.addEventListener("click", () => friendNoteDialog.close());
cancelFriendNoteDialogButton.addEventListener("click", () => friendNoteDialog.close());
closeImagePreviewButton.addEventListener("click", closeImagePreview);
copyProfileIdButton.addEventListener("click", copyProfileId);
lookupFriendButton.addEventListener("click", lookupFriend);
refreshRequestsButton.addEventListener("click", refreshQuietly);
contactManagerButton.addEventListener("click", () => {
  contactPanelMode = "manager";
  selectedContactFriendId = null;
  mobileContactOpen = true;
  render();
});
friendRequestsToggle.addEventListener("click", () => {
  friendRequestsExpanded = !friendRequestsExpanded;
  selectedContactFriendId = null;
  contactPanelMode = "requests";
  render();
});
contactsToggle.addEventListener("click", () => {
  contactsExpanded = !contactsExpanded;
  render();
});
contactMessageButton.addEventListener("click", async () => {
  if (!selectedContactFriendId) {
    return;
  }
  await openConversation(selectedContactFriendId);
});
editFriendNoteButton.addEventListener("click", openFriendNoteDialog);
sidebarSearchInput.addEventListener("input", scheduleSearch);
messageList.addEventListener("click", (event) => {
  const voiceButton = event.target.closest(".voice-message");
  if (voiceButton) {
    playVoiceMessage(voiceButton);
    return;
  }
  const attachmentButton = event.target.closest(".attachment-open");
  if (attachmentButton) {
    openImagePreview(attachmentButton.dataset.src);
  }
});
attachButton.addEventListener("click", () => messageFileInput.click());
voiceButton.addEventListener("click", startVoiceRecording);
cancelVoiceButton.addEventListener("click", cancelVoiceRecording);
sendVoiceButton.addEventListener("click", sendVoiceRecording);
messageFileInput.addEventListener("change", () => {
  selectedMessageFile = messageFileInput.files?.[0] ?? null;
  renderAttachmentPreview();
});
avatarInput.addEventListener("change", () => {
  const file = avatarInput.files?.[0];
  if (!file) {
    return;
  }
  const previewUrl = URL.createObjectURL(file);
  profilePreviewAvatar.textContent = "";
  profilePreviewAvatar.style.backgroundImage = `url("${previewUrl}")`;
  profilePreviewAvatar.classList.add("has-image");
  avatarHint.textContent = file.name;
  avatarFileName.textContent = file.name;
  avatarHint.classList.remove("error");
});
requestList.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) {
    return;
  }
  const requestId = button.dataset.id;
  const action = button.dataset.action;
  button.disabled = true;
  try {
    if (action === "accept") {
      const payload = await api(`/api/friend-requests/${requestId}/accept`, { method: "POST" });
      activeFriendId = payload.friend.id;
      selectedContactFriendId = payload.friend.id;
      contactPanelMode = "friend";
      await loadAppData();
    } else {
      await api(`/api/friend-requests/${requestId}/decline`, { method: "POST" });
      await loadFriendRequests();
    }
    render();
  } catch {
    await refreshQuietly();
  }
});
friendProfileIdInput.addEventListener("input", () => {
  const normalized = normalizeProfileId(friendProfileIdInput.value);
  friendProfileIdInput.value = normalized;
  resetLookupCard();
  friendIdHint.textContent = isValidProfileId(normalized)
    ? "先查找用户，再发送好友申请。"
    : "ID 需要 4-20 位，可使用字母、数字、下划线或短横线。";
  friendIdHint.classList.toggle("error", Boolean(normalized) && !isValidProfileId(normalized));
});
profileIdInput.addEventListener("input", () => {
  const normalized = normalizeProfileId(profileIdInput.value);
  const name = profileNameInput.value.trim() || currentUser.display_name || "我";
  profileIdInput.value = normalized;
  profilePreviewName.textContent = `${name} · @${normalized || currentUser.profile_id}`;
  profileHint.textContent = isValidProfileId(normalized)
    ? "别人可以通过这个 ID 添加你。"
    : "ID 需要 4-20 位，可使用字母、数字、下划线或短横线。";
  profileHint.classList.toggle("error", Boolean(normalized) && !isValidProfileId(normalized));
});
profileNameInput.addEventListener("input", () => {
  const name = profileNameInput.value.trim() || "我";
  const profileId = normalizeProfileId(profileIdInput.value) || currentUser.profile_id;
  profilePreviewName.textContent = `${name} · @${profileId}`;
  if (!profilePreviewAvatar.classList.contains("has-image")) {
    profilePreviewAvatar.textContent = getInitial(name);
  }
});

friendForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const user = lookedUpUser ?? (await lookupFriend());
  const note = friendNoteInput.value.trim();

  if (!user) {
    return;
  }

  try {
    await api("/api/friend-requests", {
      method: "POST",
      body: JSON.stringify({ profile_id: user.profile_id, note }),
    });
    await loadFriendRequests();
    friendIdHint.textContent = "好友申请已发送。";
    friendIdHint.classList.remove("error");
    closeFriendDialog();
    render();
  } catch (error) {
    friendIdHint.textContent = error.message;
    friendIdHint.classList.add("error");
    friendProfileIdInput.focus();
  }
});

profileForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const displayName = profileNameInput.value.trim();
  const profileId = normalizeProfileId(profileIdInput.value);
  const status = profileStatusInput.value.trim();
  const avatarFile = avatarInput.files?.[0] ?? null;
  profileIdInput.value = profileId;

  if (!displayName) {
    profileNameInput.focus();
    return;
  }

  if (!isValidProfileId(profileId)) {
    profileHint.textContent = "ID 需要 4-20 位，可使用字母、数字、下划线或短横线。";
    profileHint.classList.add("error");
    profileIdInput.focus();
    return;
  }

  try {
    const payload = await api("/api/me", {
      method: "PATCH",
      body: JSON.stringify({
        display_name: displayName,
        profile_id: profileId,
        status,
      }),
    });
    currentUser = payload.user;

    if (avatarFile) {
      const formData = new FormData();
      formData.append("file", avatarFile);
      const avatarPayload = await api("/api/me/avatar", {
        method: "POST",
        body: formData,
      });
      currentUser = avatarPayload.user;
    }

    closeProfileDialog();
    render();
  } catch (error) {
    profileHint.textContent = error.message;
    profileHint.classList.add("error");
    profileIdInput.focus();
  }
});

friendNoteForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const friend = friends.find((item) => item.id === selectedContactFriendId);
  if (!friend) {
    friendNoteDialog.close();
    return;
  }

  try {
    const payload = await api(`/api/friends/${friend.id}`, {
      method: "PATCH",
      body: JSON.stringify({ note: friendNoteEditInput.value.trim() }),
    });
    friends = friends.map((item) => (item.id === friend.id ? payload.friend : item));
    friendNoteDialog.close();
    render();
  } catch (error) {
    friendNoteHint.textContent = error.message;
    friendNoteHint.classList.add("error");
  }
});

async function sendOutgoingMessage(text, file = null) {
  const friend = getPeerById(activeFriendId);

  if (isSendingMessage || !friend || (!text && !file)) {
    return;
  }

  const tempId = `local-${Date.now()}`;
  const optimisticMessage = {
    id: tempId,
    sender_id: currentUser.id,
    receiver_id: friend.id,
    body: text,
    attachment_url: file ? URL.createObjectURL(file) : null,
    attachment_type: file?.type ?? null,
    attachment_name: file?.name ?? null,
    created_at: new Date().toISOString(),
    read_at: null,
    pending: true,
  };

  isSendingMessage = true;
  messages[friend.id] = [...(messages[friend.id] ?? []), optimisticMessage];
  clearComposer();
  render();

  try {
    let payload;
    if (file) {
      const formData = new FormData();
      formData.append("friend_id", friend.id);
      formData.append("body", text);
      formData.append("file", file);
      payload = await api("/api/messages/upload", {
        method: "POST",
        body: formData,
      });
    } else {
      payload = await api("/api/messages", {
        method: "POST",
        body: JSON.stringify({
          friend_id: friend.id,
          body: text,
        }),
      });
    }
    messages[friend.id] = (messages[friend.id] ?? []).map((message) => (message.id === tempId ? payload.message : message));
    if (optimisticMessage.attachment_url) {
      URL.revokeObjectURL(optimisticMessage.attachment_url);
    }
    render();
  } catch (error) {
    messages[friend.id] = (messages[friend.id] ?? []).map((message) =>
      message.id === tempId ? { ...message, pending: false, failed: true } : message
    );
    activeStatus.textContent = error.message;
    render();
  } finally {
    isSendingMessage = false;
    render();
  }
}

messageForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  await sendOutgoingMessage(messageInput.value.trim(), selectedMessageFile);
});

messageInput.addEventListener("input", () => {
  messageInput.style.height = "";
  messageInput.style.height = `${messageInput.scrollHeight}px`;
});

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && event.altKey) {
    event.preventDefault();
    const start = messageInput.selectionStart;
    const end = messageInput.selectionEnd;
    messageInput.value = `${messageInput.value.slice(0, start)}\n${messageInput.value.slice(end)}`;
    messageInput.selectionStart = start + 1;
    messageInput.selectionEnd = start + 1;
    messageInput.dispatchEvent(new Event("input"));
    return;
  }
  if (event.key === "Enter") {
    event.preventDefault();
    messageForm.requestSubmit();
  }
});

document.addEventListener("keydown", (event) => {
  if (!imagePreviewDialog.open) {
    return;
  }
  if (event.key === " " || event.key === "Escape") {
    event.preventDefault();
    closeImagePreview();
  }
});

async function init() {
  if (!token) {
    showAuthScreen();
    return;
  }

  try {
    await loadAppData({ includeMessages: false });
    showApp();
    warmActiveMessages();
  } catch {
    logout();
  }
}

init();
