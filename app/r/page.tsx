import type { Metadata } from "next";

import { ReceiverClient } from "@/components/ReceiverClient";

export const metadata: Metadata = {
  title: "A private letter",
  description: "A private letter, sealed in a link and opened under the fireworks.",
  robots: { index: false, follow: false },
};

export default function ReceiverPage() {
  return <ReceiverClient />;
}
