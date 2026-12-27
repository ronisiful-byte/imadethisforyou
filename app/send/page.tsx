import type { Metadata } from "next";

import { SendClient } from "@/components/SendClient";

export const metadata: Metadata = {
  title: "Your sealed link",
  description: "Your letter is encrypted in your browser and packed into a private link and QR card.",
  robots: { index: false, follow: false },
};

export default function SendPage() {
  return <SendClient />;
}
