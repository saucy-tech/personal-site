import EmailLink from '@/components/EmailLink';
import PageLayout from '@/components/PageLayout';
import { Metadata } from 'next';
import { pageMetadata } from '@/utils/open-graph';
import ClientTipJar from '@/components/ClientTipJar';
import { validators } from '@/utils/security';

export const metadata: Metadata = pageMetadata({
  title: 'Support Me',
  description: "Support Brandon's writing, projects, and long-term vision for his family.",
  path: '/support',
  ownCardAlt: "Support Brandon Sauceda's writing and projects",
});

interface SupportPageProps {
  searchParams: Promise<{ memo?: string }>;
}

export default async function Support({ searchParams }: SupportPageProps) {
  const { memo: rawMemo } = await searchParams;
  const memoCheck = validators.text(rawMemo ?? '', 500);
  const initialMemo =
    memoCheck.valid && memoCheck.sanitized && memoCheck.sanitized.length > 0
      ? memoCheck.sanitized
      : undefined;

  return (
    <PageLayout title="Support Me" readingWidth>
      <p className="text-base leading-relaxed text-(--text-secondary)">
        Choose a way to support my work and our family.
      </p>

      <section id="lightning-tip-jar" className="scroll-mt-8">
        <h2 className="text-2xl font-semibold">Lightning Tip Jar</h2>
        {/* TipJar is client-only: placeholder shown during SSR */}
        <ClientTipJar key={initialMemo ?? 'default'} initialMemo={initialMemo} />
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Gift to My Son&apos;s 529 Plan</h2>
        <div className="rounded-sm border border-(--surface-border) bg-(--surface) p-6">
          <p className="text-(--text-secondary) mb-3">
            Invest in my son&apos;s future through our Ugift code:
          </p>
          <a
            href="https://www.ugift529.com/gifttpl/ugift/create/viewGiftCodeDetails.cs?ugiftcode=21W-40K"
            target="_blank"
            rel="noopener noreferrer"
            className="a11y-focus-ring block text-sm wrap-break-word bg-(--background) border border-(--surface-border) p-3 rounded-sm text-(--accent) underline underline-offset-4 transition-colors hover:bg-(--surface-hover)"
          >
            21W-40K
          </a>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Gift to My Son&apos;s Trump Account</h2>
        <div className="rounded-sm border border-(--surface-border) bg-(--surface) p-6">
          <p className="text-(--text-secondary) mb-4">
            Family and friends can email me for the private contribution link.
          </p>
          <EmailLink
            subject="Trump Account contribution link"
            className="a11y-focus-ring inline-block rounded-sm bg-(--accent) px-4 py-2 text-sm font-medium text-(--on-accent) transition hover:bg-(--accent-dark)"
          >
            Request the contribution link
          </EmailLink>
        </div>
      </section>
    </PageLayout>
  );
}
