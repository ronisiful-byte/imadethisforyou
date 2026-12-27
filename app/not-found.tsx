import { EmptyNotice } from "@/components/screens";
import { SiteFooter } from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <div className="flex min-h-[100svh] flex-col">
      <EmptyNotice
        title="This page drifted away."
        copy="The address may be mistyped, or the page packed up for the night. The shore is this way."
        actionLabel="Back to the shore"
      />
      <SiteFooter />
    </div>
  );
}
