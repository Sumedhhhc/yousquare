import { io } from 'socket.io-client';
import eventBus from './eventBus';

const socket = io('http://localhost:8001', { path: '/socket.io', transports: ['polling', 'websocket'] });

socket.on('connect', () => {
  console.log('Socket connected, id=', socket.id);
  console.log('[SOCKET] CONNECTED', socket.id);
});

socket.on('disconnect', () => {
  console.log('[SOCKET] DISCONNECTED');
});

socket.on('connected', (data) => {
  console.log('Server emitted connected:', data);
});

socket.on('connect_error', (err) => {
  console.error('Socket connect_error', err);
});

// Presence updates from server: { user_id, online }
socket.on('presence_update', (data) => {
  try{ eventBus.emit('presence_update', data); }catch(_e){}
});

// Forward AI replies to listeners (Chat will handle adding to UI when open)
socket.on('ai_reply', (m) => {
  try{ eventBus.emit('ai_reply', m); }catch(_e){}
});

export default socket;
