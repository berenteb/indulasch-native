/**
 * The default "balanced" skips, minus ExpoConfigVersions: bumping `version` in app.json must change
 * the fingerprint, so that a version bump always produces a new store build instead of an OTA update.
 *
 * @type {import('@expo/fingerprint').Config}
 */
module.exports = {
  sourceSkips: [
    'PackageJsonAndroidAndIosScriptsIfNotContainRun',
    'ExpoConfigRuntimeVersionIfString',
    'EasJson',
    'Easignore',
    'AutolinkingConfigPaths',
  ],
};
