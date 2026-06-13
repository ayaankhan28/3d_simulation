const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Support .cjs files (needed by some three.js addons)
config.resolver.sourceExts.push('cjs');

module.exports = config;
