# InduláSch Native

![supports iOS](https://img.shields.io/badge/iOS-999999.svg?style=flat-square&logo=APPLE&labelColor=999999&logoColor=fff)
![supports Android](https://img.shields.io/badge/Android-A4C639.svg?style=flat-square&logo=ANDROID&labelColor=A4C639&logoColor=fff)

[![runs with Expo Go](https://img.shields.io/badge/Runs%20with%20Expo%20Go-4630EB.svg?style=flat-square&logo=EXPO&labelColor=f3f3f3&logoColor=000)](exp://exp.host/@berenteb/indulasch?release-channel=default)

Mobile application for iOS and Android based on React Native & Expo.

![Screenshot](https://warp.sch.bme.hu/images/1290x2796bb)

## Development

1. Create a `.env` file with an `API_URL=<backend url>` field to have the application working.
2. Install dependencies with `yarn install`
3. Run with `yarn ios` or `yarn android`

## Release

Releases are automatic. GitHub Actions runs the checks, then starts an EAS workflow:

| Push to   | iOS                                                     | Android                  |
| --------- | ------------------------------------------------------- | ------------------------ |
| `staging` | TestFlight                                              | Google Play open testing |
| `main`    | App Store: submitted for review, released once approved | Google Play production   |

Each platform decides on its own whether it needs a new binary, based on the native
[fingerprint](https://docs.expo.dev/versions/latest/sdk/fingerprint/):

- **Only JS or assets changed:** published over the air with EAS Update. No store review.
- **Native code, native dependencies, app config or `version` changed:** new build, submitted to the stores.

An update only ever reaches binaries with the same fingerprint, so JS cannot land on a build that lacks its native code.

### Making a store release

1. Bump `version` in `app.json` and `package.json`. Native changes always need this, because the App Store does not accept
   new builds for a version that is already released. Build numbers are managed by EAS.
2. Update `fastlane/release_notes.txt`, the App Store "What's New" text.
3. Merge to `staging`, test, then merge `staging` to `main`.
4. Reset `staging` to `main`. `main` only takes squash merges, so the branches drift apart otherwise.

The GitHub job only starts the release, so green there does not mean it reached the stores. Check the run on expo.dev
before merging to `main`.

If a build succeeds but its submission fails, fix the cause and run `eas submit -p <ios|android> -e <staging|production> --id <build id>`.
Do not rely on pushing again: the build already exists, so the next run would only publish an update.
For iOS production, submit for App Review by hand in App Store Connect afterwards.

### One-time setup

- **App Store Connect API key** (App Manager role), as variables in the EAS `production` environment:
  `APP_STORE_CONNECT_API_KEY_KEY_ID`, `APP_STORE_CONNECT_API_KEY_ISSUER_ID` and `APP_STORE_CONNECT_API_KEY_KEY`
  (contents of the `.p8` file). Used only to submit for App Review.
- **Google Play:** the service account in EAS credentials needs permission to release to production and testing tracks.
  Open testing must be set up in Play Console, and the app needs production access.
- **GitHub:** the `EXPO_TOKEN`, `EXPO_PUBLIC_API_KEY` and `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` secrets and the
  `EXPO_PUBLIC_API_URL` variable.
