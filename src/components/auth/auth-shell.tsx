import type { ReactNode } from "react";
import { PageHero } from "@/components/page-hero";

/** Heading band plus a centred card, shared by the account pages. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="ambient flex-1 overflow-x-clip">
      <PageHero title={title} subtitle={subtitle} />
      <div className="mx-auto w-full max-w-md px-4 pb-16">
        <div className="glass -mt-8 rounded-3xl p-5 sm:p-7">{children}</div>
      </div>
    </div>
  );
}

/** Placeholder while a form that reads the URL (e.g. ?next=) loads. */
export function FormSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <span className="block h-12 animate-pulse rounded-full bg-line" />
      <span className="block h-12 animate-pulse rounded-xl bg-line" />
      <span className="block h-12 animate-pulse rounded-xl bg-line" />
      <span className="block h-12 animate-pulse rounded-full bg-line" />
    </div>
  );
}
