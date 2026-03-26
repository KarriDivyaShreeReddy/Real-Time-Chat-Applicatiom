import { configureStore, createSlice } from '@reduxjs/toolkit';

// Auth slice
const authSlice = createSlice({
  name: 'auth',
  initialState: { user: null, token: localStorage.getItem('token'), loading: false, error: null },
  reducers: {
    setCredentials: (state, { payload }) => { state.user = payload.user; state.token = payload.token; localStorage.setItem('token', payload.token); },
    updateUser: (state, { payload }) => { state.user = { ...state.user, ...payload }; },
    logout: (state) => { state.user = null; state.token = null; localStorage.removeItem('token'); },
    setAuthLoading: (state, { payload }) => { state.loading = payload; },
    setAuthError: (state, { payload }) => { state.error = payload; },
  },
});

// Conversations slice
const convSlice = createSlice({
  name: 'conversations',
  initialState: { list: [], activeId: null, loading: false },
  reducers: {
    setConversations: (state, { payload }) => { state.list = payload; },
    setActiveConversation: (state, { payload }) => { state.activeId = payload; },
    addConversation: (state, { payload }) => { if (!state.list.find(c => c._id === payload._id)) state.list.unshift(payload); },
    updateConversation: (state, { payload }) => {
      const idx = state.list.findIndex(c => c._id === payload._id);
      if (idx >= 0) state.list[idx] = { ...state.list[idx], ...payload };
    },
    updateParticipant: (state, { payload: user }) => {
      state.list = state.list.map((conv) => {
        const participants = conv.participants?.map((p) => (p._id === user._id ? { ...p, ...user } : p));
        return { ...conv, participants };
      });
    },
    updateLastMessage: (state, { payload }) => {
      const conv = state.list.find(c => c._id === payload.conversationId);
      if (conv) { conv.lastMessage = payload.message; conv.lastActivity = new Date().toISOString(); state.list.sort((a, b) => new Date(b.lastActivity) - new Date(a.lastActivity)); }
    },
    setConvLoading: (state, { payload }) => { state.loading = payload; },
  },
});

// Messages slice
const msgSlice = createSlice({
  name: 'messages',
  initialState: { byConversation: {}, loading: false },
  reducers: {
    setMessages: (state, { payload: { conversationId, messages } }) => { state.byConversation[conversationId] = messages; },
    appendMessage: (state, { payload: { conversationId, message } }) => {
      if (!state.byConversation[conversationId]) state.byConversation[conversationId] = [];
      const exists = state.byConversation[conversationId].find(m => m._id === message._id || m.tempId === message.tempId);
      if (!exists) state.byConversation[conversationId].push(message);
      else { const idx = state.byConversation[conversationId].indexOf(exists); state.byConversation[conversationId][idx] = { ...exists, ...message }; }
    },
    updateMessage: (state, { payload: { conversationId, messageId, update } }) => {
      const msgs = state.byConversation[conversationId];
      if (msgs) { const idx = msgs.findIndex(m => m._id === messageId); if (idx >= 0) msgs[idx] = { ...msgs[idx], ...update }; }
    },
    deleteMessage: (state, { payload: { conversationId, messageId } }) => {
      if (state.byConversation[conversationId]) state.byConversation[conversationId] = state.byConversation[conversationId].filter(m => m._id !== messageId);
    },
    addReaction: (state, { payload: { conversationId, messageId, reactions } }) => {
      const msgs = state.byConversation[conversationId];
      if (msgs) { const m = msgs.find(m => m._id === messageId); if (m) m.reactions = reactions; }
    },
    prependMessages: (state, { payload: { conversationId, messages } }) => {
      if (!state.byConversation[conversationId]) state.byConversation[conversationId] = [];
      state.byConversation[conversationId] = [...messages, ...state.byConversation[conversationId]];
    },
    setMsgLoading: (state, { payload }) => { state.loading = payload; },
  },
});

// UI slice
const uiSlice = createSlice({
  name: 'ui',
  initialState: { typing: {}, onlineUsers: {}, activeTab: 'chats', profilePanelOpen: false, searchOpen: false, notifications: [] },
  reducers: {
    setTyping: (state, { payload: { conversationId, userId, isTyping } }) => {
      if (!state.typing[conversationId]) state.typing[conversationId] = {};
      if (isTyping) state.typing[conversationId][userId] = true;
      else delete state.typing[conversationId][userId];
    },
    setUserOnline: (state, { payload: { userId, isOnline, lastSeen } }) => {
      state.onlineUsers[userId] = { isOnline, lastSeen };
    },
    setActiveTab: (state, { payload }) => { state.activeTab = payload; },
    setProfilePanel: (state, { payload }) => { state.profilePanelOpen = payload; },
    setSearchOpen: (state, { payload }) => { state.searchOpen = payload; },
    addNotification: (state, { payload }) => { state.notifications.unshift({ ...payload, id: Date.now() }); },
    removeNotification: (state, { payload }) => { state.notifications = state.notifications.filter(n => n.id !== payload); },
  },
});

// Requests slice
const reqSlice = createSlice({
  name: 'requests',
  initialState: { incoming: [], outgoing: [] },
  reducers: {
    setIncomingRequests: (state, { payload }) => { state.incoming = payload; },
    addIncomingRequest: (state, { payload }) => { if (!state.incoming.find(r => r._id === payload._id)) state.incoming.unshift(payload); },
    removeRequest: (state, { payload }) => { state.incoming = state.incoming.filter(r => r._id !== payload); },
  },
});

export const { setCredentials, updateUser, logout, setAuthLoading, setAuthError } = authSlice.actions;
export const { setConversations, setActiveConversation, addConversation, updateConversation, updateParticipant, updateLastMessage, setConvLoading } = convSlice.actions;
export const { setMessages, appendMessage, updateMessage, deleteMessage: deleteMessageAction, addReaction, prependMessages, setMsgLoading } = msgSlice.actions;
export const { setTyping, setUserOnline, setActiveTab, setProfilePanel, setSearchOpen, addNotification, removeNotification } = uiSlice.actions;
export const { setIncomingRequests, addIncomingRequest, removeRequest } = reqSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    conversations: convSlice.reducer,
    messages: msgSlice.reducer,
    ui: uiSlice.reducer,
    requests: reqSlice.reducer,
  },
});
