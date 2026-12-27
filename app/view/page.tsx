import type { Metadata } from "next";

import { ReceiverClient } from "@/components/ReceiverClient";

export const metadata: Metadata = {
  title: "A private letter",
  description: "A private letter, sealed in a link and opened under the fireworks.",
  robots: { index: false, follow: false },
};

/** Alias of /r so either receiver path works. Share links use /r. */
export default function ViewPage() {
  return <ReceiverClient />;
}
