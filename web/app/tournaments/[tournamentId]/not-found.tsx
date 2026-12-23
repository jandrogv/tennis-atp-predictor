import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";

export default function UnavailableEdition() {
  return (
    <section className="atp-panel p-6">
      <PageHeader title="Tournament edition unavailable"
        description="This edition is missing from the current release. The archive lists the seasons and results available for each tournament." />
      <Link prefetch={false} href="/tournaments/archive"
        className="atp-table-link inline-flex min-h-11 items-center text-sm font-semibold">
        Browse the edition archive
      </Link>
    </section>
  );
}
