import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css"; // <-- THIS LINE IS KEY!

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Multi-Modal RAG ChatBot",
  description: "Upload and chat with your multi-modal documents.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}