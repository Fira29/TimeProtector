# TimeProtector
# 🔒 TimeProtector

**Protect your time from the apps that waste it.**

TimeProtector is an Android app that locks the social media apps *you* choose (TikTok, Instagram and others) during the times *you* set, and releases them exactly when the block ends. When you try to open a blocked app, you are sent to the home screen and shown your own reason: *"Instagram is blocked until 6:00 AM. You said: I want to sleep better."*

![Platform](https://img.shields.io/badge/platform-Android-3DDC84?logo=android&logoColor=white)
![Language](https://img.shields.io/badge/language-Kotlin-7F52FF?logo=kotlin&logoColor=white)
![UI](https://img.shields.io/badge/UI-Jetpack%20Compose-4285F4?logo=jetpackcompose&logoColor=white)
![Min SDK](https://img.shields.io/badge/minSdk-26-blue)
![Status](https://img.shields.io/badge/status-in%20development-orange)
![License](https://img.shields.io/badge/license-MIT-green)

> **Status:** early development. The core blocking engine is being built first (see the [Roadmap](#-roadmap)). Features marked ✅ are done, 🚧 are in progress, and 🔜 are planned.

---

## 📖 Table of contents

- [Why TimeProtector?](#-why-timeprotector)
- [Features](#-features)
- [How it works](#-how-it-works)
- [Screenshots](#-screenshots)
- [Tech stack](#-tech-stack)
- [Getting started](#-getting-started)
- [Permissions explained](#-permissions-explained)
- [Project structure](#-project-structure)
- [Roadmap](#-roadmap)
- [Privacy](#-privacy)
- [Known limitations](#-known-limitations)
- [Testing](#-testing)
- [Contributing](#-contributing)
- [Similar apps](#-similar-apps)
- [License](#-license)
- [Author](#-author)

---

## 💡 Why TimeProtector?

Hours disappear into endless scrolling. Built-in timers are easy to dismiss with one tap, and many blocker apps are complicated, require accounts, or push subscriptions.

TimeProtector has one simple promise:

1. Pick the apps that waste your time.
2. Set when they should be locked and write *why*.
3. The app is truly blocked, then released exactly when you said.

It is designed to work **offline**, **without an account**, and on **low-end phones**.

## ✨ Features

| Feature | Status |
|---|---|
| Detect which app is in the foreground | 🚧 |
| Block a selected app and send the user to the home screen | 🚧 |
| Personal message overlay with the user's own reason and release time | 🚧 |
| Time ranges that cross midnight (for example 9 PM to 6 AM) | 🚧 |
| Choose any installed app, with social media suggested first | 🔜 |
| Different time range, days and reason for each app | 🔜 |
| Rules saved locally and restored after a phone restart | 🔜 |
| Notification when an app is available again | 🔜 |
| Emergency unlock with friction (wait, typed phrase, daily limit, 5-minute relock) | 🔜 |
| Strict mode (no editing or unlocking during a block) | 🔜 |
| History and stats (blocked attempts, time saved, streaks) | 🔜 |
| Permission health check with one-tap fixes | 🔜 |
| Brand-specific battery guides (Tecno, Infinix, Xiaomi, Samsung) | 🔜 |
| Multi-language support (including Amharic and Afaan Oromoo) | 🔜 |
| iOS version (Screen Time APIs) | 💭 Idea |

## ⚙️ How it works

Android does not allow one app to close another. TimeProtector works by **detecting, covering and releasing**:

```
User opens a blocked app
        │
        ▼
Accessibility service detects the foreground app
        │
        ▼
Is the app on the block list AND is the time inside the block range?
   │ No → do nothing, the app opens normally
   │ Yes
   ▼
Send the user to the home screen
        │
        ▼
Show an overlay card: name, reason, release time
        │
        ▼
Card fades; the attempt is logged
        │
        ▼
At the release time the block ends and a notification says the app is available
```

**Overnight ranges.** A block like 21:00 to 06:00 has a start later than its end, so a naive "after start and before end" check never matches. TimeProtector stores times as minutes since midnight and uses two cases:

```kotlin
fun isBlockedNow(start: Int, end: Int, now: Int): Boolean =
    if (start <= end) now in start until end   // same day, e.g. 08:00 to 12:00
    else now >= start || now < end             // crosses midnight, e.g. 21:00 to 06:00
```

## 📸 Screenshots

> Screenshots will be added as the screens are built.

| Dashboard | Rule setup | Block message |
|---|---|---|
| _coming soon_ | _coming soon_ | _coming soon_ |

## 🧰 Tech stack

| Area | Technology |
|---|---|
| Language | Kotlin |
| UI | Jetpack Compose, Material 3 |
| Blocking engine | AccessibilityService, overlay (`TYPE_APPLICATION_OVERLAY`) |
| Local storage | Room (rules, logs), DataStore (settings) |
| Background work | Foreground service, AlarmManager (exact alarms), WorkManager |
| Optional protection | Device Admin (uninstall friction) |
| Testing | JUnit (unit tests), real-device testing |
| Crash reports (later) | Firebase Crashlytics |
| Min / target SDK | 26 / latest stable |

No backend is required for the first versions. Everything runs on the device.

## 🚀 Getting started

### Requirements

- [Android Studio](https://developer.android.com/studio) (latest stable)
- JDK 17 (bundled with recent Android Studio)
- A **real Android phone** (Android 8.0 or newer) with Developer Options and USB debugging enabled. Emulators behave differently for accessibility services and background limits.

### Run the project

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/TimeProtector.git
cd TimeProtector

# 2. Open the folder in Android Studio and let Gradle sync
# 3. Connect your phone and press Run (▶)
```

### First-time setup on the phone

1. Open the app and follow the permission steps (see the next section).
2. Go to **Settings → Accessibility → TimeProtector** and turn the service on.
3. Allow **Display over other apps** for TimeProtector.
4. Add a rule, set the time range to start in 2 minutes, open the chosen app, and confirm you land on the home screen and see your message.

> **"Restricted setting" message?** On newer Android versions, apps installed outside the Play Store may be blocked from accessibility. Open the app's info page, tap the three-dot menu, choose **Allow restricted settings**, then try again.

## 🔐 Permissions explained

TimeProtector asks only for what the blocker needs.

| Permission | Why it is needed |
|---|---|
| Accessibility service | To know which app is currently on screen and to send the user to the home screen. It does **not** read screen content, passwords or messages. |
| Display over other apps | To show the message card on top of the home screen. |
| Notifications | To tell you when an app is available again. |
| Exact alarms | To release the block at the exact minute you set. |
| Foreground service | To keep the blocker running reliably in the background. |
| Battery optimization exemption | So the phone does not stop the blocker (important on some brands). |
| Device Admin (optional) | To make uninstalling harder during a block. |

## 🗂 Project structure

> Planned structure; it will change as the app grows.

```
TimeProtector/
├── app/src/main/
│   ├── java/com/example/timeprotector/
│   │   ├── service/        # AppWatcherService (accessibility), foreground service
│   │   ├── overlay/        # BlockOverlay (message card)
│   │   ├── rules/          # TimeRules, block logic, release scheduling
│   │   ├── data/           # Room database, DAOs, repositories
│   │   ├── ui/             # Compose screens and theme
│   │   └── MainActivity.kt
│   ├── res/xml/            # accessibility_service_config.xml
│   └── AndroidManifest.xml
├── docs/                   # diagrams and design notes
└── README.md
```

## 🗺 Roadmap

- [ ] **Milestone 1: Proof of concept.** Log the foreground app, block one hard-coded app, show the overlay message, add the time check with overnight support.
- [ ] **Milestone 2: Rules and storage.** Save rules (app, start, end, days, reason) in Room and read them from the database.
- [ ] **Milestone 3: Core screens.** Permissions setup, app picker, rule setup, dashboard.
- [ ] **Milestone 4: Reliability.** Emergency unlock, release notification, survive reboot, strict mode.
- [ ] **Milestone 5: Hardening and polish.** Battery and brand fixes, stats, themes, languages, permission health check.
- [ ] **Milestone 6: Launch.** Closed testing, privacy policy, Google Play release.
- [ ] **Later:** iOS version, website-blocking browser extension, optional cloud backup.

## 🛡 Privacy

- **Everything stays on your device.** Rules, reasons and logs are stored locally.
- No account is required and no personal data is sent to a server.
- The accessibility service reads only the **package name** of the foreground app to decide whether to block it.
- Crash reporting, if added later, will be clearly disclosed and optional.

A full privacy policy will be published before the Play Store release.

## ⚠️ Known limitations

- Android does not allow one app to force-close or force-open another app. TimeProtector covers the app and sends you home, then notifies you when it is available. It cannot reopen the app by itself.
- Some phone brands aggressively stop background apps. Follow the in-app battery guide for your brand.
- A determined user can bypass any blocker (for example by disabling the accessibility service). TimeProtector aims for **friction**, not a jail, and warns when a permission is turned off.
- Google Play has specific rules for accessibility services. The app includes a clear consent screen explaining why it is needed.
- iOS is not supported yet. Apple's Screen Time APIs work very differently and need special approval.

## 🧪 Testing

Run the unit tests (including the overnight time-range cases):

```bash
./gradlew test
```

Key cases for a 21:00 to 06:00 block:

| Time | Expected |
|---|---|
| 20:59 | Not blocked |
| 21:00 | Blocked |
| 23:30 | Blocked |
| 02:00 | Blocked |
| 06:00 | Not blocked (released exactly on time) |
| 07:00 | Not blocked |

Always test blocking behavior on a **real device**, ideally from more than one brand.

## 🤝 Contributing

Contributions, ideas and bug reports are welcome.

1. Fork the repository.
2. Create a branch: `git checkout -b feature/short-description`
3. Commit your changes: `git commit -m "Add short description"`
4. Push the branch and open a Pull Request.

Please keep pull requests small and describe how you tested them on a real device.

## 🔍 Similar apps

TimeProtector is inspired by the problem these apps also solve: AppBlock, Opal, ScreenZen, one sec, StayFree, Freedom, and the built-in Digital Wellbeing and Screen Time. TimeProtector focuses on a simple three-tap setup, personal reason messages, offline use without an account, and support for low-end phones and local languages.

## 📄 License

This project is licensed under the **MIT License**. Add a `LICENSE` file to the repository (GitHub can generate one from "Add file → Create new file → LICENSE").

## 👤 Author

**Your Name**
GitHub: [@your-username](https://github.com/your-username)

Built as a solo project for learning, portfolio and a real launch.

---

⭐ If this project helps you, consider giving it a star.
