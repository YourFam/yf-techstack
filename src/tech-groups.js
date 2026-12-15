export const TECH_GROUPS = [
  {
    label: "Languages",
    keys: [
      ["typescript", "TypeScript"],
      ["javascript", "JavaScript"],
      ["jsx", "JSX"],
      ["python", "Python"],
      ["css", "CSS"],
      ["scss", "Sass"],
      ["kotlin", "Kotlin"],
      ["c", "C"],
      ["cplusplus", "C++"],
      ["bash", "Bash"],
      ["objectivec", "Objective-C"],
    ],
  },
  {
    label: "App",
    keys: [
      ["react", "React"],
      ["reactrouterdom", "React Router"],
      ["expojs", "Expo"],
      ["headlessui", "Headless UI"],
      ["heroicons", "Heroicons"],
      ["zod", "Zod"],
    ],
  },
  {
    label: "Runtime and build",
    keys: [
      ["nodejs", "Node.js"],
      ["npm", "npm"],
      ["nvm", "nvm"],
      ["vite", "Vite"],
      ["eslint", "ESLint"],
      ["docker", "Docker"],
    ],
  },
  {
    label: "Test",
    keys: [
      ["vitest", "Vitest"],
      ["playwright", "Playwright"],
    ],
  },
  {
    label: "Data and hosting",
    keys: [
      ["postgresql", "PostgreSQL"],
      ["netlify", "Netlify"],
      ["render", "Render"],
      ["gcp", "Google Cloud"],
    ],
  },
  {
    label: "Services",
    keys: [
      ["github", "GitHub"],
      ["openai", "OpenAI"],
      ["sentry", "Sentry"],
      ["posthog", "PostHog"],
      ["mcp", "MCP"],
    ],
  },
];

export function knownTechKeys() {
  return new Set(TECH_GROUPS.flatMap((group) => group.keys.map(([key]) => key)));
}
