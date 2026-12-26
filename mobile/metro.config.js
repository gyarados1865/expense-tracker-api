const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The rules, the category colours and the pictures are shared with the website.
const website = path.join(__dirname, "..", "public");
config.watchFolders = [...(config.watchFolders || []), path.join(website, "js"), path.join(website, "images")];

module.exports = config;
