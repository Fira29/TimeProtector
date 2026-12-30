# TimeProtector Milestones & Roadmap

Aligned with the roadmap in [README.md](../README.md).

## Milestone 0: Setup
- [x] React Native project with TypeScript (`react-native` 0.78, `minSdk 26`)
- [x] Repository docs (`ARCHITECTURE.md`, `MILESTONES.md`, `LICENSE`)
- [ ] First run on a real Android phone (`npm run android`)

## Milestone 1: Native Proof of Concept
- [x] `TimeRules.kt` with same-day and overnight support + JUnit unit tests
- [x] `AppWatcherService.kt` (`AccessibilityService`) reading foreground package name only
- [x] `GLOBAL_ACTION_HOME` redirect + `BlockOverlay.kt` (`TYPE_APPLICATION_OVERLAY`) card

## Milestone 2: The Bridge (`NativeBlocker`)
- [x] `RuleStore.kt` on-device storage for rules, attempt logs, strict mode, and daily emergency limits
- [x] `BlockerModule.kt` & `BlockerPackage.kt` registered in `MainApplication.kt`
- [x] `src/native/NativeBlocker.ts` TypeScript bridge wrapper + `src/utils/timeRules.ts` + Jest tests

## Milestone 3: Core Screens
- [x] Welcome & Permissions onboarding flow (with Accessibility prominent disclosure)
- [x] App Picker screen (search + social media suggested first)
- [x] Rule Setup / Editor screen (start/end time, days, overnight notice, personal reason)
- [x] Dashboard screen (protection status banner, active rules, toggle, delete)

## Milestone 4: Reliability
- [x] `ReleaseScheduler.kt` + `ReleaseAlarmReceiver.kt` ("app available again" notifications)
- [x] `BootReceiver.kt` (re-arm alarms and foreground service after reboot/update)
- [x] Emergency Unlock friction modal (15s wait, typed phrase, daily limit, 5-minute relock)
- [x] Strict Mode (no editing, disabling, or unlocking while an app is actively blocked)
- [x] Optional Device Admin (`TimeProtectorAdminReceiver.kt`)

## Milestone 5: Hardening & Polish
- [x] Stats & history screen (blocked today, total blocked, estimated time saved, streak, per-app counts)
- [x] Permission Health Check & OEM battery guides (Tecno/Infinix, Xiaomi, Samsung)
- [x] Multi-language support (`en`, `am` Amharic, `om` Afaan Oromoo)
- [ ] Multi-brand real-device verification

## Milestone 6: Launch
- [ ] Closed testing, release signing config, and Play Console Accessibility declaration
- [ ] Publish Privacy Policy
- [ ] Google Play release
