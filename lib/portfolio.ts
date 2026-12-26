import type { ToolId } from "@/lib/toolkit";

export const profile = {
  name: "Bilal Ahmed",
  initials: "BA",
  title: "Full-stack developer for web and mobile",
  location: "Karachi, Pakistan",
  email: "bilalahmeddev409@gmail.com",
  phone: "+923199244031",
  phoneLabel: "+92 319 9244031",
  linkedin: "https://www.linkedin.com/in/bilalahmed78",
  github: "https://github.com/bilalahmed804",
  intro:
    "I build the app people touch, the server behind it and the database underneath, with React, Next.js, React Native, Node.js and MongoDB. 3+ years of hands-on work, now on production Android and iOS apps at Cybertron Labs in Karachi.",
};

export const mailto = `mailto:${profile.email}?subject=Hello%20Bilal`;

export type ProjectId = "ride-sharing" | "casa" | "smit";

export interface Project {
  id: ProjectId;
  name: string;
  kind: string;
  summary: string;
  /** What was built in each layer, in display order. */
  layers: { name: string; work: string }[];
  tools: ToolId[];
  /** Skills without a logo, for the filter on the stack board. */
  skills?: string[];
  link?: { href: string; label: string };
}

export const projects: Project[] = [
  {
    id: "ride-sharing",
    name: "Ride-Sharing App",
    kind: "Full-stack demo project",
    summary:
      "Riders and drivers, connected in real time through ride requests, suggestions and live location tracking.",
    layers: [
      { name: "Interface", work: "React Native app and an admin panel, with Google Maps" },
      { name: "Server", work: "Node.js and Express.js, with Socket.IO for live updates" },
      { name: "Database", work: "MongoDB for users, rides and earnings" },
    ],
    tools: ["react-native", "nodejs", "express", "mongodb", "socketio", "google-maps", "css"],
    skills: ["Live location tracking"],
  },
  {
    id: "casa",
    name: "Casa Das Campas",
    kind: "E-commerce website, live",
    summary:
      "A responsive storefront for a Portuguese maker of tombstones and funerary monuments, with an SEO-friendly structure.",
    layers: [
      { name: "Interface", work: "Next.js storefront with server-side rendering and Tailwind CSS" },
      { name: "Content", work: "Dynamic content managed through Sanity CMS" },
    ],
    tools: ["nextjs", "tailwind", "sanity"],
    link: { href: "https://casadascampas.pt/", label: "Visit casadascampas.pt" },
  },
  {
    id: "smit",
    name: "SMIT Student Portal",
    kind: "Learning management system, team project",
    summary: "The official LMS of Saylani Mass IT Training, serving students, teachers and administrators.",
    layers: [
      { name: "Interface", work: "Contributed screens for all three roles in React.js and Tailwind CSS" },
      { name: "Server", work: "Connected them to the platform’s REST APIs" },
    ],
    tools: ["react", "tailwind", "nodejs", "express", "mongodb"],
    skills: ["REST APIs"],
    link: { href: "https://lms.saylaniit.com/", label: "Visit the portal" },
  },
];
