# Store Admin (Mozhu Admin)

A clean mobile admin app for WooCommerce stores that run **Product Glide 1.39+**.
Confirm orders, manage orders and products, supplier accounts and store settings from your phone.

- Sign in with the website address and your normal WordPress login (Administrator or Order Manager).
- Everything comes from the website: brand name, logo, statuses, couriers, call results, WhatsApp text and settings sections. Nothing about one store is hard-coded, so the same app works on any store with Product Glide.
- The site side lives in Product Glide (`includes/class-pg-app-api.php`, REST namespace `product-glide/v1/app`).

## Install on Android

Every push to `main` builds an APK (GitHub Actions → *Android APK*) and publishes it under **Releases**.
Open the latest release on your phone, download the `.apk` and open it. New builds install over the old one.

## Develop

```bash
npm install
npx expo start
```

Screens live in `src/app` (Expo Router). Shared UI is in `src/ui`, API and helpers in `src/lib`.

To add a settings section from a theme or plugin, hook `pg_app_settings_groups` in WordPress; the app draws it automatically.
