// Wraps app.json. Android-only overrides (version 1.1.0) so the iOS version/config stays unchanged.
const base = require('./app.json').expo;

module.exports = () => {
  if (process.env.EAS_BUILD_PLATFORM === 'ios') return { ...base };
  return { ...base, version: '1.1.0' };
};
