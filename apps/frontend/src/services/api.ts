import axios from 'axios';

const API_URL = 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  signup: async (username: string, password: string) => {
    const response = await api.post('/signup', { username, password, type: 'user' });
    return response.data;
  },

  signin: async (username: string, password: string) => {
    const response = await api.post('/signin', { username, password });
    return response.data;
  },
};

export const spaceAPI = {
  getAllSpaces: async () => {
    const response = await api.get('/space/all');
    return response.data;
  },

  getSpace: async (spaceId: string) => {
    const response = await api.get(`/space/${spaceId}`);
    return response.data;
  },

  createSpace: async (name: string, dimensions: string) => {
    const response = await api.post('/space', { name, dimensions });
    return response.data;
  },
};

export const elementAPI = {
  getAllElements: async () => {
    const response = await api.get('/elements');
    return response.data;
  },
};

export const avatarAPI = {
  getAllAvatars: async () => {
    const response = await api.get('/avatars');
    return response.data;
  },

  updateMetadata: async (avatarId: string) => {
    const response = await api.post('/user/metadata', { avatarId });
    return response.data;
  },
};

export default api;