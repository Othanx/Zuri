import type { Config } from "tailwindcss";
const config: Config = { content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"], theme: { extend: { colors: { zuri: { ink: "#090909", orange: "#ff6b24" } } } }, plugins: [] };
export default config;
