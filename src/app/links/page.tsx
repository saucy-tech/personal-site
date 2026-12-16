import {
  ArrowTrendingUpIcon,
  BoltIcon,
  CalculatorIcon,
  ChartBarIcon,
  CircleStackIcon,
} from '@heroicons/react/24/outline';
import { Metadata } from 'next';

import LinkCard from '@/components/LinkCard';
import PageLayout from '@/components/PageLayout';
import { pageMetadata } from '@/utils/open-graph';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Bitcoin Links',
    description: 'Favorite Bitcoin trackers, calculators, and dashboards.',
    path: '/links',
  }),
  robots: { index: false, follow: false },
};

const links = [
  {
    title: 'Strategy Tracker',
    description: "Charts and analytics for MicroStrategy's Bitcoin acquisitions",
    href: 'https://www.saylortracker.com/?tab=charts',
    icon: <ChartBarIcon className="h-5 w-5" aria-hidden />,
  },
  {
    title: 'Strive Tracker',
    description: "Monitor Strive's corporate Bitcoin treasury holdings",
    href: 'https://treasury.strive.com/',
    icon: <ArrowTrendingUpIcon className="h-5 w-5" aria-hidden />,
  },
  {
    title: 'FBTC Calculator',
    description: "Calculate BTC exposure through Fidelity's FBTC ETF",
    href: 'https://bitbo.io/buy/fbtc-btc-calculator/',
    icon: <CalculatorIcon className="h-5 w-5" aria-hidden />,
  },
  {
    title: 'STRC.Live',
    description: "Live tracker for Strategy's Bitcoin preferred stocks, including STRC and SATA.",
    href: 'https://strc.live/',
    icon: <BoltIcon className="h-5 w-5" aria-hidden />,
  },
  {
    title: 'HodlBase',
    description: 'Bitcoin accumulation tracker and portfolio insights',
    href: 'https://www.hodlbase.io/',
    icon: <CircleStackIcon className="h-5 w-5" aria-hidden />,
  },
];

export default function Links() {
  return (
    <PageLayout title="₿ Bitcoin Links" readingWidth>
      <p className="text-sm text-(--text-secondary)">
        Favorite trackers, calculators, and dashboards.
      </p>

      <section className="divide-y divide-(--surface-border)">
        {links.map((link) => (
          <LinkCard
            key={link.href}
            title={link.title}
            href={link.href}
            icon={link.icon}
            description={link.description}
          />
        ))}
      </section>
    </PageLayout>
  );
}
