const { withAppBuildGradle, withSettingsGradle } = require('@expo/config-plugins');

const withSherpaOnnx = (config) => {
  config = withSettingsGradle(config, (config) => {
    const linkEntry = `
include ':react-native-sherpa-onnx'
project(':react-native-sherpa-onnx').projectDir = new File(rootDir, '../node_modules/react-native-sherpa-onnx/android')
`;
    if (!config.modResults.contents.includes("include ':react-native-sherpa-onnx'")) {
      config.modResults.contents += linkEntry;
    }
    return config;
  });

  config = withAppBuildGradle(config, (config) => {
    const dependencyLine = "implementation project(':react-native-sherpa-onnx')";
    if (!config.modResults.contents.includes(dependencyLine)) {
      config.modResults.contents = config.modResults.contents.replace(
        /dependencies\s*\{/,
        `dependencies {\n    ${dependencyLine}`
      );
    }
    return config;
  });

  return config;
};

module.exports = ({ config }) => {
  return {
    ...config,
    name: "LibreRead",
    slug: "LibreRead",
    version: "1.0.0",
    icon: "./assets/images/icon.png",
    android: {
      package: "com.judemoses.LibreRead",
      newArchEnabled: true,
    },

    plugins: [
      "expo-dev-client",
      "expo-asset",
      "expo-av",
      "expo-file-system",
      [
        "expo-build-properties",
        {
          android: {
            newArchEnabled: true,
            packagingOptions: {
              pickFirst: ["**/libc++_shared.so"],
              doNotStrip: ["**/lib_sherpa-onnx.so", "**/libonnxruntime.so"]
            }
          }
        }
      ],
      withSherpaOnnx
    ]
  };
};
