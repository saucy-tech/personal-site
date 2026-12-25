import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import PageLayout from '@/components/PageLayout';
import { pageMetadata } from '@/utils/open-graph';

export const metadata: Metadata = pageMetadata({
  title: 'Bitcoin Resources',
  description: 'Explore the ideas and resources that shaped my understanding of Bitcoin.',
  path: '/bitcoin',
  ownCardAlt: 'Bitcoin Resources: the ideas that shaped how I understand Bitcoin',
});

// Theme tokens, so the cards and links follow all four palettes.
const cardClass = 'rounded-sm border border-(--surface-border) bg-(--surface) p-6';
const linkClass = 'a11y-focus-ring rounded-xs text-(--accent) underline underline-offset-4';

export default function Bitcoin() {
  return (
    <PageLayout title="Why I save in Bitcoin" readingWidth>
      {/* VISUAL HOOK */}
      <figure className="mx-auto w-full max-w-md">
        <Image
          src="/bitcoin-journey.png"
          alt="Six-panel cartoon of a man who starts out worried, considers gold, and ends up smiling about Bitcoin. The panel captions are listed below."
          width={1024}
          height={1536}
          sizes="(min-width: 480px) 448px, 100vw"
          className="mb-4 h-auto w-full rounded-sm border border-(--surface-border)"
        />
        {/* The captions are part of the picture, so repeat them as real text. */}
        <figcaption className="text-sm leading-relaxed text-(--text-secondary)">
          <ol className="list-inside list-decimal space-y-1">
            <li>Realizing there&apos;s a big problem</li>
            <li>Understanding the root cause</li>
            <li>Considering the previous solution: gold</li>
            <li>Understanding the limitations of gold</li>
            <li>Understanding how Bitcoin works</li>
            <li>Realizing that Bitcoin solves the problem better than gold</li>
          </ol>
        </figcaption>
      </figure>

      {/* PERSONAL STORY */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Why this matters to me</h2>
        <div className={`${cardClass} space-y-4`}>
          <p>
            As a Christian, I care about truth, integrity, and other people. The longer I looked at
            how the money system works, the more it cut against those things: it rewards debt,
            punishes saving, and moves wealth quietly from one group to another.
          </p>
          <p>
            Bitcoin changed how I think about money. It&apos;s transparent, hard to corrupt, and
            runs on rules that don&apos;t bend. That fits how I try to handle money: stewardship,
            fairness, a long time horizon.
          </p>
          <p>
            I&apos;m still learning. But I think this matters beyond the financial side. If
            you&apos;re curious, here&apos;s where I&apos;d start.
          </p>
        </div>
      </section>

      {/* START HERE SECTION */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Start here</h2>
        <div className={`${cardClass} space-y-6`}>
          <div className="text-center mb-6">
            <p className="text-lg mb-4">New to Bitcoin? Start with this documentary.</p>
            <div className="max-w-2xl mx-auto">
              <a
                href="https://www.youtube.com/watch?v=oksraL7wN6Q"
                target="_blank"
                rel="noopener noreferrer"
                className="a11y-focus-ring block rounded-sm bg-(--accent) px-6 py-3 font-semibold text-(--on-accent) transition-colors duration-200 hover:bg-(--accent-dark)"
              >
                Watch &quot;God Bless Bitcoin&quot; →
              </a>
            </div>
          </div>

          <div className="border-t border-(--surface-border) pt-6">
            <h3 className="text-xl font-semibold mb-4">Want to go deeper?</h3>
            <p className="mb-4">After watching the documentary, I recommend these resources:</p>
            <ul className="list-disc list-inside space-y-2">
              <li>
                <strong>Read:</strong>{' '}
                <a
                  href="https://river.com/learn/bitcoin-in-10-minutes/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Bitcoin in 10 Minutes – River
                </a>{' '}
                – A concise guide covering the essentials of Bitcoin in 10 minutes.
              </li>
              <li>
                <strong>Read:</strong>{' '}
                <a
                  href="https://www.amazon.com/Bitcoin-Standard-Decentralized-Alternative-Central/dp/1119473861"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  The Bitcoin Standard
                </a>{' '}
                – The most comprehensive book on Bitcoin&apos;s role in monetary history.
              </li>
              <li>
                <strong>Watch:</strong>{' '}
                <a
                  href="https://www.youtube.com/watch?v=4rvTppy1qLI&list=PL2jAZ0x9H0bQFY6wIbQfnrnIlqMcSHd6X"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  What is Money? – Michael Saylor Series
                </a>{' '}
                – A deep dive into the nature of money, time, and energy.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* GROWING RESOURCE LIST */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Growing resource list</h2>
        <div className={`${cardClass} space-y-6`}>
          <p className="mb-2">
            A curated list of resources that have shaped my understanding of Bitcoin - from
            technical deep dives to philosophical discussions about money and society. I&apos;ll
            keep adding to it as I discover more valuable content.
          </p>

          <div>
            <h3 className="text-xl font-semibold mb-3">Read</h3>
            <ul className="list-disc list-inside space-y-2">
              <li>
                <a
                  href="https://river.com/content/entering-the-dual-money-era"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Entering The Dual Money Era – River Financial
                </a>{' '}
                <span className="text-sm text-(--text-secondary)">(Nov 2024)</span> – A compelling
                thesis on how Bitcoin will replace the dollar as a way to save while dollars remain
                for spending.
              </li>
              <li>
                <a
                  href="https://www.amazon.com/Price-Tomorrow-Technology-Deflation-Abundant/dp/1999257405"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  The Price of Tomorrow – Jeff Booth
                </a>{' '}
                <span className="text-sm text-(--text-secondary)">(Jan 2020)</span> – Explores how
                technology and deflation will shape our future.
              </li>
              <li>
                <a
                  href="https://www.swanbitcoin.com/inventing-bitcoin/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Inventing Bitcoin – Yan Pritzker
                </a>{' '}
                <span className="text-sm text-(--text-secondary)">(Jun 2019)</span> – Short, clear,
                and great for technical newcomers.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xl font-semibold mb-3">Watch/Listen</h3>
            <ul className="list-disc list-inside space-y-2">
              <li>
                <a
                  href="https://youtu.be/Pef22g53zsg"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  Jack Mallers: Bitcoin is a Moral Revolution
                </a>{' '}
                <span className="text-sm text-(--text-secondary)">(Jun 2025)</span> – A powerful and
                emotional explanation of Bitcoin as more than just an investment - a moral
                revolution in money offering hope and fairness to a generation facing economic
                hardship.
              </li>
              <li>
                <a
                  href="https://youtu.be/Flra35NJV_I"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  THE Bitcoin Podcast: Saving in Bitcoin Ep. 1
                </a>{' '}
                <span className="text-sm text-(--text-secondary)">(Mar 2025)</span> – Jeff Booth
                joins Walker for Episode 1 to introduce Bitcoin.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* WHERE TO BUY */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">How I buy Bitcoin</h2>
        <div className={`${cardClass} space-y-4`}>
          <p>
            I use{' '}
            <a
              href="https://river.com/signup?r=6UMRATB6"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              River
            </a>{' '}
            because they prioritize security, transparency, and customer service.
          </p>
          <ul className="list-disc list-inside space-y-2">
            <li>No fees for recurring purchases (DCA)</li>
            <li>White-glove customer service and tax reports</li>
            <li>100% full-reserve custody</li>
            <li>FDIC-insured cash balances earn bitcoin interest</li>
          </ul>
          <p>
            <a
              href="https://river.com/signup?r=6UMRATB6"
              target="_blank"
              rel="noopener noreferrer"
              className={`${linkClass} font-semibold`}
            >
              → Sign up here with my referral link
            </a>
          </p>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-semibold mb-4">Notes</h2>
        <div className={`${cardClass} space-y-3 text-sm leading-relaxed`}>
          <p>
            <Link href="/notes" className={linkClass}>
              Notes
            </Link>{' '}
            covers how I use AI day to day (models, harnesses, subscriptions, gear).
          </p>
        </div>
      </section>
    </PageLayout>
  );
}
