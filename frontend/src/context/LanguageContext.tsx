"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";

export type Language = "en" | "bn";

type TranslationKey =
  | "product"
  | "features"
  | "howItWorks"
  | "pricing"
  | "signIn"
  | "getStarted"
  | "loginTitle"
  | "loginDescription"
  | "continueWithGoogle"
  | "loginTerms"
  | "eyebrow"
  | "heroTitle"
  | "heroTitleAccent"
  | "heroDescription"
  | "startTracking"
  | "seeHowItWorks"
  | "trustedBy"
  | "applications"
  | "interviews"
  | "offers"
  | "goalTitle"
  | "goalSubtitle"
  | "thisWeek"
  | "weeklyProgress"
  | "applicationsLeft"
  | "onTrack"
  | "recentApplications"
  | "viewAll"
  | "featuresEyebrow"
  | "featuresTitle"
  | "featuresDescription"
  | "featureTrackTitle"
  | "featureTrackDescription"
  | "featureAiTitle"
  | "featureAiDescription"
  | "featureReminderTitle"
  | "featureReminderDescription"
  | "featureInsightsTitle"
  | "featureInsightsDescription"
  | "stepsEyebrow"
  | "stepsTitle"
  | "stepOne"
  | "stepOneDescription"
  | "stepTwo"
  | "stepTwoDescription"
  | "stepThree"
  | "stepThreeDescription"
  | "ctaTitle"
  | "ctaDescription"
  | "createFreeAccount"
  | "footerDescription"
  | "platform"
  | "resources"
  | "company"
  | "language";

const translations: Record<Language, Record<TranslationKey, string>> = {
  en: {
    product: "Product",
    features: "Features",
    howItWorks: "How it works",
    pricing: "Pricing",
    signIn: "Sign in",
    getStarted: "Get started",
    loginTitle: "Welcome back",
    loginDescription: "Sign in to manage your organization and subscription.",
    continueWithGoogle: "Continue with Google",
    loginTerms: "By continuing, you agree to our Terms of Service and Privacy Policy.",
    eyebrow: "Your smarter job search starts here",
    heroTitle: "Turn your job search into",
    heroTitleAccent: "a daily habit.",
    heroDescription:
      "Track every application, stay on top of your goals, and let AI help you write better applications — all in one calm, focused workspace.",
    startTracking: "Start tracking for free",
    seeHowItWorks: "See how it works",
    trustedBy: "Built for ambitious job seekers",
    applications: "Applications",
    interviews: "Interviews",
    offers: "Offers",
    goalTitle: "Your daily goal",
    goalSubtitle: "Keep your momentum going",
    thisWeek: "This week",
    weeklyProgress: "Weekly progress",
    applicationsLeft: "applications left",
    onTrack: "You're on track",
    recentApplications: "Recent applications",
    viewAll: "View all",
    featuresEyebrow: "Everything you need",
    featuresTitle: "Less admin. More opportunities.",
    featuresDescription:
      "Job hunting is hard enough. Job Copilot keeps the busywork organized so you can focus on making your next great move.",
    featureTrackTitle: "Track every opportunity",
    featureTrackDescription:
      "Keep applications, contacts, stages, and notes together. Nothing falls through the cracks.",
    featureAiTitle: "Write with AI",
    featureAiDescription:
      "Create tailored cover letters and application answers in seconds, based on the role and your experience.",
    featureReminderTitle: "Stay accountable",
    featureReminderDescription:
      "Set a daily target and get a gentle email reminder when there are applications left to complete.",
    featureInsightsTitle: "See your progress",
    featureInsightsDescription:
      "Understand your search at a glance with simple insights into your application and interview pipeline.",
    stepsEyebrow: "A better way to apply",
    stepsTitle: "From intention to offer, one step at a time.",
    stepOne: "Set your target",
    stepOneDescription: "Choose how many applications you want to send each day.",
    stepTwo: "Apply with confidence",
    stepTwoDescription: "Use AI to tailor your resume notes, cover letters, and outreach.",
    stepThree: "Build momentum",
    stepThreeDescription: "Get reminders, track progress, and celebrate every milestone.",
    ctaTitle: "Make your next move count.",
    ctaDescription:
      "A focused job search compounds. Start with one daily goal and let Job Copilot handle the rest.",
    createFreeAccount: "Create your free account",
    footerDescription:
      "The calm, intelligent workspace for your next career move.",
    platform: "Platform",
    resources: "Resources",
    company: "Company",
    language: "Language",
  },
  bn: {
    product: "প্রোডাক্ট",
    features: "ফিচার",
    howItWorks: "যেভাবে কাজ করে",
    pricing: "মূল্য",
    signIn: "সাইন ইন",
    getStarted: "শুরু করুন",
    loginTitle: "আবার স্বাগতম",
    loginDescription: "আপনার প্রতিষ্ঠান ও সাবস্ক্রিপশন পরিচালনা করতে সাইন ইন করুন।",
    continueWithGoogle: "Google দিয়ে চালিয়ে যান",
    loginTerms: "চালিয়ে যাওয়ার মাধ্যমে আপনি আমাদের Terms of Service এবং Privacy Policy-তে সম্মতি দিচ্ছেন।",
    eyebrow: "আপনার স্মার্ট জব সার্চ শুরু হোক এখানে",
    heroTitle: "আপনার চাকরি খোঁজাকে বানান",
    heroTitleAccent: "দৈনন্দিন অভ্যাস।",
    heroDescription:
      "প্রতিটি অ্যাপ্লিকেশন ট্র্যাক করুন, নিজের লক্ষ্য পূরণে ফোকাস রাখুন এবং AI-এর সাহায্যে আরও ভালো আবেদন লিখুন—একটি শান্ত, গোছানো workspace-এ।",
    startTracking: "ফ্রিতে ট্র্যাকিং শুরু করুন",
    seeHowItWorks: "যেভাবে কাজ করে দেখুন",
    trustedBy: "উদ্যমী চাকরিপ্রার্থীদের জন্য তৈরি",
    applications: "অ্যাপ্লিকেশন",
    interviews: "ইন্টারভিউ",
    offers: "অফার",
    goalTitle: "আপনার দৈনিক লক্ষ্য",
    goalSubtitle: "আপনার গতি ধরে রাখুন",
    thisWeek: "এই সপ্তাহ",
    weeklyProgress: "সাপ্তাহিক অগ্রগতি",
    applicationsLeft: "টি অ্যাপ্লিকেশন বাকি",
    onTrack: "আপনি সঠিক পথে আছেন",
    recentApplications: "সাম্প্রতিক অ্যাপ্লিকেশন",
    viewAll: "সব দেখুন",
    featuresEyebrow: "আপনার যা কিছু দরকার",
    featuresTitle: "কম প্রশাসনিক কাজ। বেশি সুযোগ।",
    featuresDescription:
      "চাকরি খোঁজা এমনিতেই কঠিন। Job Copilot ব্যস্ততার কাজগুলো গুছিয়ে দেয়, যাতে আপনি আপনার পরবর্তী সেরা পদক্ষেপে মন দিতে পারেন।",
    featureTrackTitle: "প্রতিটি সুযোগ ট্র্যাক করুন",
    featureTrackDescription:
      "অ্যাপ্লিকেশন, কনট্যাক্ট, স্টেজ এবং নোট এক জায়গায় রাখুন। কিছুই হারিয়ে যাবে না।",
    featureAiTitle: "AI দিয়ে লিখুন",
    featureAiDescription:
      "পদ ও আপনার অভিজ্ঞতার ভিত্তিতে কয়েক সেকেন্ডে কভার লেটার ও আবেদন তৈরি করুন।",
    featureReminderTitle: "দায়বদ্ধ থাকুন",
    featureReminderDescription:
      "দৈনিক টার্গেট ঠিক করুন এবং অ্যাপ্লিকেশন বাকি থাকলে সময়মতো ইমেইল রিমাইন্ডার পান।",
    featureInsightsTitle: "আপনার অগ্রগতি দেখুন",
    featureInsightsDescription:
      "অ্যাপ্লিকেশন ও ইন্টারভিউ পাইপলাইনের সহজ ইনসাইটে আপনার জব সার্চ এক নজরে বুঝুন।",
    stepsEyebrow: "আবেদনের আরও ভালো উপায়",
    stepsTitle: "ইচ্ছা থেকে অফার—একটি করে ধাপে।",
    stepOne: "আপনার টার্গেট ঠিক করুন",
    stepOneDescription: "প্রতিদিন কতগুলো অ্যাপ্লিকেশন পাঠাতে চান তা বেছে নিন।",
    stepTwo: "আত্মবিশ্বাসের সাথে আবেদন করুন",
    stepTwoDescription: "AI দিয়ে রিজিউম নোট, কভার লেটার এবং আউটরিচ সাজিয়ে নিন।",
    stepThree: "গতি তৈরি করুন",
    stepThreeDescription: "রিমাইন্ডার পান, অগ্রগতি ট্র্যাক করুন এবং প্রতিটি মাইলস্টোন উদযাপন করুন।",
    ctaTitle: "আপনার পরবর্তী পদক্ষেপকে অর্থবহ করুন।",
    ctaDescription:
      "ফোকাসড জব সার্চ ধীরে ধীরে বড় ফল তৈরি করে। একটি দৈনিক লক্ষ্য দিয়ে শুরু করুন, বাকিটা Job Copilot-এর ওপর ছেড়ে দিন।",
    createFreeAccount: "ফ্রি অ্যাকাউন্ট তৈরি করুন",
    footerDescription:
      "আপনার পরবর্তী ক্যারিয়ার পদক্ষেপের জন্য শান্ত, বুদ্ধিমান workspace।",
    platform: "প্ল্যাটফর্ম",
    resources: "রিসোর্স",
    company: "কোম্পানি",
    language: "ভাষা",
  },
};

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const languageStorageKey = "job-copilot-language";
const languageChangeEvent = "language-preference-change";

function getLanguageSnapshot(): Language {
  return window.localStorage.getItem(languageStorageKey) === "bn" ? "bn" : "en";
}

function getServerLanguageSnapshot(): Language {
  return "en";
}

function subscribeToLanguage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(languageChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(languageChangeEvent, onChange);
  };
}

function saveLanguage(nextLanguage: Language) {
  window.localStorage.setItem(languageStorageKey, nextLanguage);
  window.dispatchEvent(new Event(languageChangeEvent));
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    getServerLanguageSnapshot,
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage: saveLanguage,
      t: (key: TranslationKey) => translations[language][key],
    }),
    [language],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
