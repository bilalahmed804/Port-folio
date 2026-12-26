/** `icon` is a symbol id in public/icons.svg. `color` is the logo colour on the dark board. */
const toolList = {
  react: { name: "React.js", icon: "react", color: "#61dafb" },
  "react-native": { name: "React Native", icon: "react", color: "#61dafb" },
  nextjs: { name: "Next.js", icon: "nextjs", color: "#fff" },
  typescript: { name: "TypeScript", icon: "typescript", color: "#5aa2f0" },
  javascript: { name: "JavaScript", icon: "javascript", color: "#f7df1e" },
  html: { name: "HTML", icon: "html", color: "#ff6d3f" },
  css: { name: "CSS", icon: "css", color: "#4db1f2" },
  tailwind: { name: "Tailwind CSS", icon: "tailwind", color: "#22d3ee" },
  mui: { name: "Material UI", icon: "mui", color: "#4aa5ff" },
  antdesign: { name: "Ant Design", icon: "antdesign", color: "#4c9bff" },
  shadcn: { name: "shadcn/ui", icon: "shadcn", color: "#fff" },
  expo: { name: "Expo", icon: "expo", color: "#fff" },
  android: { name: "Android", icon: "android", color: "#3ddc84" },
  ios: { name: "iOS", icon: "apple", color: "#fff" },
  nodejs: { name: "Node.js", icon: "nodejs", color: "#7fd05a" },
  express: { name: "Express.js", icon: "express", color: "#fff" },
  jwt: { name: "JWT", icon: "jwt", color: "#fff" },
  mongodb: { name: "MongoDB", icon: "mongodb", color: "#5ccb5f" },
  sanity: { name: "Sanity CMS", icon: "sanity", color: "#ff7d70" },
  redux: { name: "Redux Toolkit", icon: "redux", color: "#b497f0" },
  "tanstack-query": { name: "TanStack Query", icon: "tanstack-query", color: "#ff5a68" },
  "google-maps": { name: "Google Maps", icon: "google-maps", color: "#6ea8ff" },
  socketio: { name: "Socket.IO", icon: "socketio", color: "#fff" },
  git: { name: "Git", icon: "git", color: "#ff6b4a" },
  github: { name: "GitHub", icon: "github", color: "#fff" },
  cloudinary: { name: "Cloudinary", icon: "cloudinary", color: "#8398ff" },
  "google-play": { name: "Google Play", icon: "google-play", color: "#48d6a0" },
  "app-store": { name: "App Store", icon: "app-store", color: "#4fb4ff" },
} as const;

export type ToolId = keyof typeof toolList;
export const tools: Record<ToolId, { name: string; icon: string; color: string }> = toolList;

/** `span` is the width on the 12-column board. `skills` have no logo. */
export const toolGroups: { title: string; span: number; tools: ToolId[]; skills: string[] }[] = [
  {
    title: "Frontend",
    span: 7,
    tools: ["react", "nextjs", "typescript", "javascript", "html", "css", "tailwind", "mui", "antdesign", "shadcn"],
    skills: [],
  },
  {
    title: "Mobile",
    span: 5,
    tools: ["react-native", "expo", "android", "ios"],
    skills: ["React Native CLI", "Deep linking", "QR scanning"],
  },
  {
    title: "Backend and APIs",
    span: 5,
    tools: ["nodejs", "express", "jwt"],
    skills: ["REST APIs", "Authentication", "Nodemailer", "Multer"],
  },
  { title: "Data, state and CMS", span: 7, tools: ["mongodb", "sanity", "redux", "tanstack-query"], skills: [] },
  {
    title: "Maps and real time",
    span: 5,
    tools: ["google-maps", "socketio"],
    skills: ["WebSockets", "Live location tracking"],
  },
  {
    title: "Tools and delivery",
    span: 7,
    tools: ["git", "github", "cloudinary", "google-play", "app-store"],
    skills: ["Dependency upgrades", "Bug fixing"],
  },
];
