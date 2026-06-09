const { getDefaultConfig } = require('expo/metro-config');

module.exports = (async () => {
  const config = getDefaultConfig(__dirname);
  // you can add custom transformer/resolve settings here if needed
  return config;
})();
