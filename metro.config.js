const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Resolve react-dom to a shim for React Native compatibility
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "react-dom") {
    return {
      filePath: require.resolve("./shims/react-dom.js"),
      type: "sourceFile",
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withNativeWind(config, { input: "./global.css" });
