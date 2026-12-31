# Publishing OrangeBuddy V1

The first store release is **V1**. Its numeric package version is `1.0.0`.

Run python build.py. Upload only the appropriate ZIP from dist. Check that manifest.json sits at its root. Keep signing credentials out of this project. Increase the version before each update and retain existing listing identities.

## Prepare first

Use a public HTTPS URL for the contents of PRIVACY.md. A private GitHub URL is inaccessible to reviewers. Add a real support address, prepare screenshots with fabricated study data and verify permission disclosures. Explain local storage, AfterBoards access for study tracking and capture, and player access for playback detection. Provide reviewers with an authorized way to try account-only features. Never share your personal account. Check site terms and rights before distributing any capture functionality. Test on real target browsers and devices before claiming compatibility.

## Upload paths

1. [Chrome Web Store](https://developer.chrome.com/docs/webstore/publish) — Register a developer account, pay the one-time registration fee and enable two-step verification. Add a new item with OrangeBuddy-V1-Chromium.zip. Complete listing, screenshots, privacy, distribution and review instructions. Submit. Vivaldi and Brave users can install the Chrome listing.
2. [Microsoft Edge Add-ons](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension) — Enroll in Partner Center, create an extension and upload OrangeBuddy-V1-Chromium.zip. Complete availability, properties, listings and testing notes. Submit for certification.
3. [Firefox Add-ons](https://extensionworkshop.com/documentation/publish/submitting-an-add-on/) — Sign into the developer hub, enable two-factor authentication and submit OrangeBuddy-V1-Firefox.zip. Choose public listing for discovery or self-distribution for a signed XPI. Supply OrangeBuddy-V1-Review-Source.zip as review source and python build.py as build instructions. Preserve the Gecko ID for updates. Resolve validator findings before submitting.
4. [Safari Web Extension Packager](https://developer.apple.com/documentation/safariservices/packaging-and-distributing-safari-web-extensions-with-app-store-connect) — Join the Apple Developer Program. Use App Store Connect to package OrangeBuddy-V1-Safari.zip. Supply the requested app identifiers and a compliant opaque container app icon. The transparent browser icon is separate. Test with TestFlight on macOS and iOS, complete privacy and listing details, then submit for review.

These are unsigned build outputs. The repository and release ZIPs alone do not create store listings or provide store approval.
