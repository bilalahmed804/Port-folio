import type { ToolId } from "@/lib/toolkit";

export const job = {
  title: "React Native Developer",
  company: "Cybertron Labs",
  period: "2025 to present",
  summary:
    "I develop and maintain production Android and iOS applications, including a logistics app, using React Native CLI and Expo. I turn product requirements into reliable, user-facing features.",
  /** Tools and skills used at work, for the filter on the stack board. */
  tools: [
    "react-native", "expo", "android", "ios", "google-maps", "socketio", "google-play", "app-store",
  ] satisfies ToolId[],
  skills: [
    "React Native CLI", "Deep linking", "QR scanning", "REST APIs", "Authentication", "Dependency upgrades", "Bug fixing",
  ],
  highlights: [
    {
      title: "Maps and real time",
      text: "Implement Google Maps features, deep linking, QR scanning and real-time communication.",
      icons: ["google-maps", "socketio"],
    },
    {
      title: "APIs and workflows",
      text: "Integrate REST APIs, and work with backend developers on authentication, navigation and application workflows.",
      icons: ["nodejs", "jwt"],
    },
    {
      title: "Stability",
      text: "Resolve critical bugs and UI issues, upgrade dependencies, and improve performance and stability.",
      icons: ["react", "git"],
    },
    {
      title: "Store releases",
      text: "Support Google Play Store and Apple App Store deployments and ongoing production work.",
      icons: ["google-play", "app-store"],
    },
  ],
};

/** Bars on the timeline. Years are decimal: 2023.83 is the start of November 2023. */
export const timeline = {
  from: 2023,
  to: 2027,
  bars: [
    { name: "SMIT", period: "Nov 2023 to Dec 2024", start: 2023.83, end: 2025, current: false },
    { name: job.company, period: job.period, start: 2025, end: 2027, current: true },
  ],
};

export const credentials = [
  { kind: "Training", name: "Web and Mobile App Development, MERN Stack", place: "Saylani Mass IT Training (SMIT)" },
  { kind: "Education", name: "Intermediate, Engineering", place: "Government Degree College 7/D, North Karachi" },
  { kind: "Certification", name: "Cisco CyberOps Associate", place: "Jawan Pakistan Institute" },
  { kind: "Certification", name: "Cisco IT Essentials: PC Hardware and Software", place: "Jawan Pakistan Institute" },
];
