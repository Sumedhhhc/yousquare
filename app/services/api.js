import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'axios';
import eventBus from './eventBus';

const API = create({
  baseURL: 'http://localhost:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Log outgoing requests to verify payload matches backend model
API.interceptors.request.use(
  (config) => {
    try {
      console.log('[API] Request:', config.method?.toUpperCase(), config.url, 'data=', config.data);
    } catch (e) {
      console.log('[API] Request logging failed', e);
    }
    // ensure JSON content-type
    config.headers = config.headers || {};
    if (!config.headers['Content-Type']) config.headers['Content-Type'] = 'application/json';
    return config;
  },
  (error) => Promise.reject(error)
);

API.interceptors.response.use(
  async (resp) => {
    // On successful login/register responses, persist user info if present
    try {
      const data = resp?.data;
      if (data && data.id) {
        await AsyncStorage.setItem('userId', data.id);
        await AsyncStorage.setItem('userName', data.name || '');
        await AsyncStorage.setItem('aiEnabled', String(data.ai_enabled || false));
        // notify user updated
        eventBus.emit('user_updated', { id: data.id, name: data.name, ai_enabled: data.ai_enabled });
      }
    } catch (e) {
      // ignore storage errors
    }
    return resp;
  },
  (err) => {
    try {
      console.error('[API] Response error:', err?.response?.status, err?.response?.data);
    } catch (e) {
      console.error('[API] Response error logging failed', e);
    }
    return Promise.reject(err);
  }
);

export default API;
