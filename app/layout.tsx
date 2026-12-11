import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Courier_Prime } from "next/font/google";
import "./globals.css";

const bigShoulders = Big_Shoulders({
  variable: "--font-big-shoulders",
  subsets: ["latin"],
  weight: ["700", "900"],
});

const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const title = "Showup: Skip the gym, go on the Wall of Shame";
const description =
  "Post a workout photo every day. Miss one and AI writes your scouting report on the Wall of Shame. Marcus says he is sick. Rule on his excuse now, no sign-up.";

export const metadata: Metadata = {
  title,
  description,
  applicationName: "Showup",
  openGraph: { title, description, siteName: "Showup", type: "website" },
  twitter: { card: "summary", title, description },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${bigShoulders.variable} ${courierPrime.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
