export type LanguageCode = 'en' | 'am' | 'om';

export interface TranslationStrings {
  appName: string;
  navHome: string;
  navStats: string;
  navSettings: string;
  protectionActive: string;
  setupNeeded: string;
  fixPermissions: string;
  blockApp: string;
  emptyTitle: string;
  emptySubtitle: string;
  blockedNow: string;
  tempUnlocked: string;
  emergencyUnlock: string;
  strictLockedNotice: string;
  chooseAppTitle: string;
  searchAppsPlaceholder: string;
  suggestedSocial: string;
  allApps: string;
  ruleSetupTitle: string;
  startTime: string;
  releaseTime: string;
  crossesMidnight: string;
  activeDays: string;
  yourReason: string;
  reasonHint: string;
  saveRule: string;
  deleteRule: string;
  onboardingTitle: string;
  onboardingSubtitle: string;
  welcomeTagline: string;
  welcomeNameLabel: string;
  welcomeNamePlaceholder: string;
  welcomePrivacyNote: string;
  welcomeGetStarted: string;
  disclosureTitle: string;
  disclosureBody: string;
  disclosureContinue: string;
  statsTitle: string;
  blockedToday: string;
  totalBlocked: string;
  timeSaved: string;
  focusStreak: string;
  settingsTitle: string;
  strictMode: string;
  strictModeDesc: string;
  permissionsHealth: string;
  batteryGuide: string;
  language: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: {
    appName: 'TimeProtector',
    navHome: 'Home',
    navStats: 'Stats',
    navSettings: 'Settings',
    protectionActive: 'Protection Active',
    setupNeeded: 'Setup Needed',
    fixPermissions: 'Fix Permissions',
    blockApp: 'Block App',
    emptyTitle: 'No apps blocked yet',
    emptySubtitle:
      'Pick an app that wastes your time, choose when to lock it, and write your reason why.',
    blockedNow: 'Blocked now',
    tempUnlocked: '5-min unlock',
    emergencyUnlock: 'Emergency unlock',
    strictLockedNotice: 'Strict mode is active while this app is blocked.',
    chooseAppTitle: 'Choose App to Block',
    searchAppsPlaceholder: 'Search installed apps…',
    suggestedSocial: 'Suggested Social Apps',
    allApps: 'All Installed Apps',
    ruleSetupTitle: 'Set Block Rule',
    startTime: 'Start Time',
    releaseTime: 'Release Time',
    crossesMidnight: 'Crosses midnight (ends next morning)',
    activeDays: 'Active Days',
    yourReason: 'Your Reason (shown when blocked)',
    reasonHint: 'e.g. I want to sleep better',
    saveRule: 'Save Rule',
    deleteRule: 'Delete Rule',
    onboardingTitle: 'Protect Your Time',
    onboardingSubtitle:
      'Simple permissions keep your blocks reliable and offline even when the app UI is closed.',
    welcomeTagline: 'Pick the apps. Set the time. Stay focused.',
    welcomeNameLabel: 'What should we call you?',
    welcomeNamePlaceholder: 'Abel',
    welcomePrivacyNote:
      'Everything stays privately on your device. No account needed.',
    welcomeGetStarted: 'Get started',
    disclosureTitle: 'Why Accessibility is Needed',
    disclosureBody:
      "TimeProtector uses Android's Accessibility Service solely to detect which app package opens on screen so it can return you to the home screen during a scheduled block. It does not read text, passwords, messages, or personal data, and never sends anything off your phone.",
    disclosureContinue: 'I Understand, Open Settings',
    statsTitle: 'Focus History',
    blockedToday: 'Blocked Today',
    totalBlocked: 'Total Blocked',
    timeSaved: 'Est. Time Saved',
    focusStreak: 'Focus Streak',
    settingsTitle: 'Settings',
    strictMode: 'Strict Mode',
    strictModeDesc:
      'Prevent editing rules or using emergency unlock while a rule is actively blocking.',
    permissionsHealth: 'Permission Health Check',
    batteryGuide: 'Battery & Brand Guide',
    language: 'Language',
  },
  am: {
    appName: 'TimeProtector',
    navHome: 'መነሻ',
    navStats: 'ስታቲስቲክስ',
    navSettings: 'ቅንብሮች',
    protectionActive: 'ጥበቃ ንቁ ነው',
    setupNeeded: 'ማስተካከያ ያስፈልጋል',
    fixPermissions: 'ፈቃዶችን አስተካክል',
    blockApp: 'መተግበሪያ አግድ',
    emptyTitle: 'ገና የታገደ መተግበሪያ የለም',
    emptySubtitle:
      'ጊዜዎን የሚወስድ መተግበሪያ ይምረጡ፣ የሚታገድበትን ሰዓት ያስቀምጡ እና ምክንያትዎን ይጻፉ።',
    blockedNow: 'አሁን ታግዷል',
    tempUnlocked: 'የ5 ደቂቃ መክፈቻ',
    emergencyUnlock: 'ድንገተኛ መክፈቻ',
    strictLockedNotice: 'ይህ መተግበሪያ በታገደበት ጊዜ ጥብቅ ሁነታ ንቁ ነው።',
    chooseAppTitle: 'የሚታገድ መተግበሪያ ይምረጡ',
    searchAppsPlaceholder: 'መተግበሪያዎችን ይፈልጉ…',
    suggestedSocial: 'የተመከሩ ማህበራዊ መተግበሪያዎች',
    allApps: 'ሁሉም የተጫኑ መተግበሪያዎች',
    ruleSetupTitle: 'የእገዳ ሕግ ያዘጋጁ',
    startTime: 'የመጀመሪያ ሰዓት',
    releaseTime: 'የመፈቻ ሰዓት',
    crossesMidnight: 'እኩለ ሌሊት ያልፋል (በሚቀጥለው ጠዋት ይፈታል)',
    activeDays: 'ንቁ ቀናት',
    yourReason: 'ምክንያትዎ (ሲታገድ የሚታይ)',
    reasonHint: 'ለምሳሌ፦ በደንብ መተኛት እፈልጋለሁ',
    saveRule: 'ሕጉን አስቀምጥ',
    deleteRule: 'ሕጉን ሰርዝ',
    onboardingTitle: 'ጊዜዎን ይጠብቁ',
    onboardingSubtitle: 'ቀላል ፈቃዶች እገዳዎ ከመስመር ውጭ በአስተማማኝ እንዲሠራ ያደርጋሉ።',
    welcomeTagline: 'መተግበሪያዎችን ይምረጡ። ሰዓቱን ያስቀምጡ። በትኩረት ይቆዩ።',
    welcomeNameLabel: 'ምን እንጠራዎ?',
    welcomeNamePlaceholder: 'አቤል',
    welcomePrivacyNote: 'ሁሉም ነገር በግል በስልክዎ ላይ ይቀመጣል። መለያ አያስፈልግም።',
    welcomeGetStarted: 'ጀምር',
    disclosureTitle: 'ተደራሽነት (Accessibility) ለምን ያስፈልጋል',
    disclosureBody:
      'TimeProtector በተመደበው የእገዳ ሰዓት ወደ መነሻ ማያ ገጽ ለመመለስ የፊት ለፊት መተግበሪያ ስምን ብቻ ይለያል። ጽሑፍን፣ የይለፍ ቃሎችን ወይም መልዕክቶችን አያነብም።',
    disclosureContinue: 'ገብቶኛል፣ ቅንብሮችን ክፈት',
    statsTitle: 'የትኩረት ታሪክ',
    blockedToday: 'ዛሬ የታገዱ',
    totalBlocked: 'ጠቅላላ የታገዱ',
    timeSaved: 'የተቆጠበ ጊዜ',
    focusStreak: 'ተከታታይ ቀናት',
    settingsTitle: 'ቅንብሮች',
    strictMode: 'ጥብቅ ሁነታ (Strict Mode)',
    strictModeDesc: 'መተግበሪያ በታገደበት ጊዜ ሕጎችን ማስተካከል ወይም ድንገተኛ መክፈቻን ይከለክላል።',
    permissionsHealth: 'የፈቃዶች ጤና ፍተሻ',
    batteryGuide: 'የባትሪ እና የስልክ ብራንድ መመሪያ',
    language: 'ቋንቋ',
  },
  om: {
    appName: 'TimeProtector',
    navHome: 'Jalqaba',
    navStats: 'Istaatistiksii',
    navSettings: 'Qindaa’ina',
    protectionActive: 'Eegumsi Jira',
    setupNeeded: 'Qindaa’inni Barbaachisa',
    fixPermissions: 'Hayyama Sirreessi',
    blockApp: 'Appii Ugguri',
    emptyTitle: 'Appiin uggurame hin jiru',
    emptySubtitle:
      'Appii yeroo kee balleessu filadhu, yeroo ugguraa kaa’i, sababa kees barreessi.',
    blockedNow: 'Amma uggurameera',
    tempUnlocked: 'Banuu daqiiqaa 5',
    emergencyUnlock: 'Banuu ariifachiisaa',
    strictLockedNotice: 'Yeroo appiin ugguramutti haalli cimaan hojii irra jira.',
    chooseAppTitle: 'Appii Ugguramu Filadhu',
    searchAppsPlaceholder: 'Appiiwwan barbaadi…',
    suggestedSocial: 'Appiiwwan Hawaasaa Yaadaman',
    allApps: 'Appiiwwan Fe’aman Hunda',
    ruleSetupTitle: 'Seera Ugguraa Qindeessi',
    startTime: 'Yeroo Jalqabaa',
    releaseTime: 'Yeroo Hiikamuu',
    crossesMidnight: 'Halkan walakkaa darba (ganama itti aanu hiikama)',
    activeDays: 'Guyyoota Hojii',
    yourReason: 'Sababa Kee (yeroo ugguramu mul’ata)',
    reasonHint: 'Fkn: Sirriitti rafuu nan barbaada',
    saveRule: 'Seera Olkaa’i',
    deleteRule: 'Seera Haqi',
    onboardingTitle: 'Yeroo Kee Eegi',
    onboardingSubtitle:
      'Hayyamoonni salphaan uggurri kee interneetii malee akka hojjetu gargaaru.',
    welcomeTagline: 'Appiiwwan filadhu. Yeroo kaa’i. Xiyyeeffannaan turi.',
    welcomeNameLabel: 'Maqaa maaliin si waamnu?',
    welcomeNamePlaceholder: 'Abel',
    welcomePrivacyNote:
      'Wanti hundi bilbila kee irratti dhuunfaatti olkaa’ama. Akkaawuntiin hin barbaachisu.',
    welcomeGetStarted: 'Jalqabi',
    disclosureTitle: 'Accessibility Maaliif Barbaachisa?',
    disclosureBody:
      'TimeProtector yeroo ugguraatti gara fuula jalqabaatti si deebisuuf maqaa appii banamee qofa adda baasa. Barreeffama, jecha darbii ykn ergaa hin dubbisu.',
    disclosureContinue: 'Naaf Galeera, Qindaa’ina Bani',
    statsTitle: 'Seenaa Xiyyeeffannoo',
    blockedToday: 'Har’a Ugguraman',
    totalBlocked: 'Walii Gala Ugguraman',
    timeSaved: 'Yeroo Qusatame',
    focusStreak: 'Guyyoota Walitti Fufan',
    settingsTitle: 'Qindaa’ina',
    strictMode: 'Haala Cimaa (Strict Mode)',
    strictModeDesc:
      'Yeroo appiin ugguramutti seera jijjiiruu ykn banuu ariifachiisaa dhorka.',
    permissionsHealth: 'Sakatta’iinsa Hayyamaa',
    batteryGuide: 'Qajeelfama Baatirii fi Bilbilaa',
    language: 'Afaan',
  },
};

