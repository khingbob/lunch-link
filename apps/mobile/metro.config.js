const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const sharedPackage = path.resolve(__dirname, "../../packages/lunch-core");

// npm links the local dependency from outside the Expo project directory.
config.watchFolders = [...new Set([...config.watchFolders, sharedPackage])];

module.exports = config;
