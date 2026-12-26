const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// The rules, the category colours and the pictures are shared with the website.
const website = path.join(__dirname, "..", "public");
config.watchFolders = [...(config.watchFolders || []), path.join(website, "js"), path.join(website, "images")];
// Files up there have no node_modules of their own to look in.
config.resolver.nodeModulesPaths = [path.join(__dirname, "node_modules")];

module.exports = config;
