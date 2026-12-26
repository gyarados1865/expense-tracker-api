const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The rules for names, emails and passwords are shared with the website.
config.watchFolders = [...(config.watchFolders || []), path.join(__dirname, "..", "public", "js")];

module.exports = config;
