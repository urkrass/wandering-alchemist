// Public classroom service origin. Never put teacher or classroom secrets here.
window.ALCHEMIST_CONFIG = {
  endpoint: ['127.0.0.1','localhost'].includes(location.hostname)
    ? 'http://127.0.0.1:2567'
    : 'https://wandering-alchemist-classroom-33wa.onrender.com'
};
