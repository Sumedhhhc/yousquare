import { create } from 'axios';

const API = create({
  baseURL: 'http://localhost:8000/api',
});

export default API;
