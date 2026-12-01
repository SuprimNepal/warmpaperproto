# Warm Paper — Google Play Store Launch Checklist

**Package ID:** `com.warmpaper.app`  
**Version Name:** `1.0.0` (`versionCode 1`)  
**Min SDK:** 24 (Android 7.0)  
**Target / Compile SDK:** 35 (Android 15 — Google Play 2025/2026 Compliant)  

---

## 1. Build Artifacts Generated
- **Play Store Signed App Bundle (`.aab`):** `android/app/build/outputs/bundle/release/app-release.aab`
- **Signed Release APK (`.apk`):** `android/app/build/outputs/apk/release/app-release.apk`
- **Debug APK (`.apk`):** `android/app/build/outputs/apk/debug/app-debug.apk`

## 2. Signing & Keystore Security
- Upload keystore generated at `android/app/warmpaper-upload.keystore` (`alias: warmpaper`).
- Keystore credentials are stored in `android/keystore.properties` (excluded from Git via `.gitignore`).
- **IMPORTANT BEFORE PRODUCTION LAUNCH:** Back up `warmpaper-upload.keystore` to an encrypted vault and enroll in **Play App Signing** in Google Play Console. Never commit `.keystore` or `keystore.properties` to source control.

## 3. Google Play Data Safety & Privacy Disclosures
- **Local-First Processing:** PDF rendering, annotation flattening, OCR (`tesseract.js`), measurements, and offline storage (`IndexedDB`) operate 100% locally on-device with zero analytics tracking.
- **Permissions Declared (`AndroidManifest.xml`):**
  - `INTERNET` / `ACCESS_NETWORK_STATE`: Optional cloud storage OAuth2, WebSocket collaboration, or BYOK AI endpoints.
  - `CAMERA` (`required=false`): Capturing jobsite inspection photos for Task/Issue pins.
  - `RECORD_AUDIO` (`required=false`): Recording coordinate-anchored voice notes on PDFs.
  - `READ_MEDIA_IMAGES` / `READ_EXTERNAL_STORAGE` (maxSdk 32): Importing user-selected documents and images.
- **AI Consent Gate:** External AI requests are blocked unless the user explicitly enables consent in Settings or the AI Assistant modal.

## 4. Store Listing Preparation
1. Upload `app-release.aab` to Google Play Console (Internal Testing → Closed Testing → Production).
2. Provide 512x512 PNG Hi-res icon, 1024x500 Feature Graphic, and Phone + 7"/10" Tablet screenshots showcasing Home, PDF Studio, Engineering Canvas, Converter, and Tasks.
3. Host a public Privacy Policy URL matching Section 3 disclosures above.
