import axios from 'axios';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data || err);
  }
);

export const authAPI = {
  signup: (data) => api.post('/auth/signup', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post(`/auth/reset-password/${token}`, { password }),
};

export const userAPI = {
  search: (q) => api.get(`/users/search?q=${q}`),
  getProfile: (id) => api.get(`/users/${id}`),
  updateProfile: (data) => api.put('/users/profile/update', data),
  sendRequest: (userId, message) => api.post(`/users/request/${userId}`, { message }),
  getIncomingRequests: () => api.get('/users/requests/incoming'),
  handleRequest: (requestId, action) => api.put(`/users/request/${requestId}`, { action }),
};

export const conversationAPI = {
  getAll: () => api.get('/conversations'),
  getDM: (userId) => api.post(`/conversations/dm/${userId}`),
  createGroup: (data) => api.post('/conversations/group', data),
  archive: (id) => api.put(`/conversations/${id}/archive`),
  pinMessage: (convId, msgId) => api.put(`/conversations/${convId}/pin/${msgId}`),
};

export const messageAPI = {
  getMessages: (convId, page = 1) => api.get(`/messages/${convId}?page=${page}`),
  sendMessage: (data) => api.post('/messages', data),
  editMessage: (id, content) => api.put(`/messages/${id}`, { content }),
  deleteMessage: (id, deleteFor) => api.delete(`/messages/${id}`, { data: { deleteFor } }),
  reactToMessage: (id, emoji) => api.post(`/messages/${id}/react`, { emoji }),
  markAsRead: (convId) => api.put(`/messages/${convId}/read`),
  searchMessages: (q) => api.get(`/messages/search?q=${q}`),
};

export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAllRead: () => api.put('/notifications/read-all'),
  markRead: (id) => api.put(`/notifications/${id}/read`),
};

export const uploadAPI = {
  uploadImage: (file) => { const fd = new FormData(); fd.append('file', file); return api.post('/uploads/image', fd); },
  uploadVideo: (file) => { const fd = new FormData(); fd.append('file', file); return api.post('/uploads/video', fd); },
  uploadAudio: (file) => { const fd = new FormData(); fd.append('file', file); return api.post('/uploads/audio', fd); },
  uploadDocument: (file) => { const fd = new FormData(); fd.append('file', file); return api.post('/uploads/document', fd); },
};

export default api;
