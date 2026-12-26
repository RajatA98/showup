import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import TabBar from "@/components/ui/TabBar";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const title = "Showup: Skip the gym, go on the Wall of Shame";
const description =
  "Post a workout photo every day. Miss one and AI writes your scouting report on the Wall of Shame.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "Showup",
  appleWebApp: {
    capable: true,
    title: "ShowUp",
    statusBarStyle: "black",
  },
  openGraph: { title, description, siteName: "Showup", type: "website" },
  twitter: { card: "summary", title, description },
};

export const viewport: Viewport = {
  themeColor: "#0c0c0e",
  width: "device-width",
  initialScale: 1,
  // The page runs under the home indicator, so the floating nav sits over it.
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <TabBar />
      </body>
    </html>
  );
}
