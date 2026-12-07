import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RepoLens — Engineering Blueprint Workspace",
  description:
    "Analyze any public GitHub repository with Gemini: animated project tree tour, interactive SVG data-flow simulator, code inspector, and Repo AI Q&A.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="solar">
      <body className="min-h-screen font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
