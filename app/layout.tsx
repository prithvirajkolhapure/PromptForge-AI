import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PromptForge AI — Prompt Optimizer",
  description:
    "Turn a rough idea into a clear, structured prompt. Compare, edit and save versions for your favorite AI tools.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
