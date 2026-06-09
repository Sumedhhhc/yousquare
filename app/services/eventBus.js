const listeners = {};

export default {
  on(event, fn) {
    listeners[event] = listeners[event] || [];
    listeners[event].push(fn);
  },
  off(event, fn) {
    if (!listeners[event]) return;
    listeners[event] = listeners[event].filter((f) => f !== fn);
  },
  emit(event, payload) {
    if (!listeners[event]) return;
    listeners[event].forEach((fn) => {
      try { fn(payload); } catch (e) { console.error('eventBus handler error', e); }
    });
  }
};
