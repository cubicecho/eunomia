const { execSync } = require('node:child_process');

// No file here holds the version, so it comes from the last release's tag.
const tag = execSync('git describe --tags --abbrev=0 --match "v[0-9]*"', { encoding: 'utf8' });

/** Before 1.0.0 a breaking change is a minor. From 1.0.0 the default rules apply. */
module.exports = tag.startsWith('v0.') ? [{ breaking: true, release: 'minor' }] : [];
