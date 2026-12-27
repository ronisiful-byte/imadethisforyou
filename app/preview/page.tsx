import type { Metadata } from "next";

import { PreviewClient } from "@/components/PreviewClient";

export const metadata: Metadata = {
  title: "Sender preview",
  description: "Step into the exact fireworks letter your receiver will open.",
};

export default function PreviewPage() {
  return <PreviewClient />;
}
