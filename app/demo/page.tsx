import type { Metadata } from "next";
import DemoBoard from "@/components/demo/DemoBoard";

export const metadata: Metadata = {
  title: "Demo: rule on Marcus's excuse | Showup",
  description: "Marcus says he is sick. You decide. No sign-up, nothing is saved.",
};

export default function DemoPage() {
  return <DemoBoard />;
}
