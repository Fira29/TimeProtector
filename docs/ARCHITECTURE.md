# TimeProtector Architecture

TimeProtector is a **React Native (TypeScript)** mobile app backed by a **native Android (Kotlin)** blocking engine (`NativeBlocker`), designed to run completely offline (`minSdk = 26`).

## Two-Layer Architecture

```
┌──────────────────────────────────────────────┐
│  React Native layer (TypeScript)             │
│  src/screens · src/navigation · src/store    │
│  src/utils/timeRules.ts · src/i18n           │
└───────────────────┬──────────────────────────┘
                    │  NativeBlocker bridge
┌───────────────────▼──────────────────────────┐
│  Native Android layer (Kotlin)               │
│  com.timeprotector.blocker                   │
│  AppWatcherService · BlockOverlay            │
│  RuleStore · TimeRules · ReleaseScheduler    │
│  BootReceiver · WatcherForegroundService     │
└──────────────────────────────────────────────┘
```

- **Native layer as source of truth**: Blocking rules, attempt logs, and emergency unlock state live in `RuleStore` (SharedPreferences-backed JSON persistence in `com.timeprotector.blocker`). `AppWatcherService` reads directly from `RuleStore` so blocking works even when the app UI is closed and the JavaScript runtime is not running.
- **React Native bridge (`BlockerModule` / `BlockerPackage`)**: Exposes `NativeBlocker` to TypeScript for CRUD operations on rules, querying installed launcher apps, checking/opening system permissions, triggering 5-minute emergency unlocks, reading attempt history/stats, and toggling strict mode.

## Privacy & Google Play Compliance

- **Offline by design**: Release builds declare no `INTERNET` permission. All rules, reasons, and attempt logs stay on the device.
- **Minimal Accessibility scope**: `canRetrieveWindowContent="false"` in `accessibility_service_config.xml`; only `event.packageName` is inspected on `TYPE_WINDOW_STATE_CHANGED`. An explicit prominent disclosure dialog is shown before opening system Accessibility settings.
- **Launcher queries**: `<queries>` declares `ACTION_MAIN` + `CATEGORY_LAUNCHER` so the App Picker lists installed apps without `QUERY_ALL_PACKAGES`.
