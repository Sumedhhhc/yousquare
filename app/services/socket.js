import { io } from 'socket.io-client';

const socket = io('http://localhost:8001', { path: '/ws/socket.io', transports: ['websocket'] });

export default socket;
