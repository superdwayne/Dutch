// Shim for react-dom to work in React Native
// This provides stub implementations for methods that @react-aria/utils tries to import

export const flushSync = (callback) => {
  // In React Native, we can just call the callback directly
  // flushSync is used to force synchronous updates in react-dom
  if (callback) {
    callback();
  }
};

export default {
  flushSync,
};
