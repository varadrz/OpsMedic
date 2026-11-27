import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "OpsMedic | AI Failure Pattern & Self-Healing Engine",
  description: "Autonomous CI/CD failure root-cause analysis and automated remediation engine.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.className} bg-white text-slate-800 antialiased selection:bg-indigo-50 selection:text-indigo-900 min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
