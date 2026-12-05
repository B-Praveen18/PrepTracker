import { useRef } from 'react';
import {
  ArrowUpRight, BookOpenCheck, Brain, Building2, ChevronLeft, ChevronRight, Code2, Database, Map, MessagesSquare,
  Network, Trophy, type LucideIcon,
} from 'lucide-react';

interface Resource {
  title: string;
  subtitle: string;
  tag: string;
  url: string;
  icon: LucideIcon;
  /** CSS background for the card. */
  bg: string;
  /** Dark text for light cards. */
  dark?: boolean;
}

/**
 * Free resources worth using alongside PrepTrack. Each card links out (new tab, or the system browser in the
 * desktop app). Names are used only to say where the link goes; no logos or branding are copied.
 */
const RESOURCES: Resource[] = [
  {
    title: 'Practice on LeetCode',
    subtitle: 'Solve the problems from your daily plan and join weekly contests',
    tag: 'DSA',
    url: 'https://leetcode.com/problemset/',
    icon: Code2,
    bg: 'radial-gradient(circle at 80% 20%, #ffa11655, transparent 55%), linear-gradient(135deg, #10131f, #1d2747)',
  },
  {
    title: "Striver's A2Z DSA Sheet",
    subtitle: 'Step-by-step DSA course from basics to advanced, with videos',
    tag: 'DSA sheet',
    url: 'https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet',
    icon: BookOpenCheck,
    bg: 'linear-gradient(135deg, #7a1f12, #e0482b)',
  },
  {
    title: 'Aptitude on IndiaBix',
    subtitle: 'Quant, logical reasoning and verbal questions with solutions',
    tag: 'Aptitude',
    url: 'https://www.indiabix.com/',
    icon: Brain,
    bg: 'linear-gradient(135deg, #ffe7a8, #ffc24d)',
    dark: true,
  },
  {
    title: 'Company test patterns',
    subtitle: 'TCS NQT, Infosys, Accenture and more on PrepInsta',
    tag: 'Online tests',
    url: 'https://prepinsta.com/',
    icon: Building2,
    bg: 'linear-gradient(135deg, #0f3b8c, #2f80ed)',
  },
  {
    title: 'Interview experiences',
    subtitle: 'Real interview rounds shared by students on GeeksforGeeks',
    tag: 'Interviews',
    url: 'https://www.geeksforgeeks.org/interview-experiences/company-interview-corner/',
    icon: MessagesSquare,
    bg: 'radial-gradient(circle at 85% 80%, #ffffff22, transparent 50%), linear-gradient(135deg, #0d5c3a, #22a06b)',
  },
  {
    title: 'NeetCode Roadmap',
    subtitle: 'DSA patterns in the order to learn them',
    tag: 'DSA patterns',
    url: 'https://neetcode.io/roadmap',
    icon: Map,
    bg: 'linear-gradient(135deg, #3b1d78, #8b5cf6)',
  },
  {
    title: 'SQL practice',
    subtitle: 'Hands-on SQL problems from basic SELECT to joins on HackerRank',
    tag: 'SQL',
    url: 'https://www.hackerrank.com/domains/sql',
    icon: Database,
    bg: 'linear-gradient(135deg, #04484a, #0ea5a0)',
  },
  {
    title: 'System Design Primer',
    subtitle: 'The classic free guide to scaling, caching and design interviews',
    tag: 'System design',
    url: 'https://github.com/donnemartin/system-design-primer',
    icon: Network,
    bg: 'radial-gradient(circle at 20% 90%, #ffffff1a, transparent 45%), linear-gradient(135deg, #1f2937, #475569)',
  },
  {
    title: 'Coding contests',
    subtitle: 'Timed contests on CodeChef to practise for online tests',
    tag: 'Mock tests',
    url: 'https://www.codechef.com/contests',
    icon: Trophy,
    bg: 'linear-gradient(135deg, #831843, #ec4899)',
  },
];

/** Horizontally scrolling row of resource cards, in the style of a feature carousel. */
export function ResourceCards() {
  const scroller = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => scroller.current?.scrollBy({ left: dir * 640, behavior: 'smooth' });

  return (
    <section aria-label="Placement resources">
      <div className="mb-2.5 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-on-surface">Placement resources</h2>
          <p className="text-xs text-on-surface-variant">Free sites worth using alongside your plan. They open in a new tab.</p>
        </div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => scroll(-1)} aria-label="Scroll resources left"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-low text-on-surface-variant transition hover:bg-surface-high hover:text-on-surface">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => scroll(1)} aria-label="Scroll resources right"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface-low text-on-surface-variant transition hover:bg-surface-high hover:text-on-surface">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div ref={scroller} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1">
        {RESOURCES.map((r) => {
          const Icon = r.icon;
          const text = r.dark ? 'text-[#4a2c00]' : 'text-white';
          const sub = r.dark ? 'text-[#6b4300]' : 'text-white/75';
          return (
            <a
              key={r.url}
              href={r.url}
              target="_blank"
              rel="noreferrer noopener"
              className="group relative flex h-[150px] w-[290px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-xl p-4 transition duration-150 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/40"
              style={{ background: r.bg }}
            >
              {/* decorative rings */}
              <span className={`pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full border-[14px] ${r.dark ? 'border-black/5' : 'border-white/10'}`} />
              <span className={`pointer-events-none absolute -bottom-10 right-10 h-20 w-20 rounded-full ${r.dark ? 'bg-black/5' : 'bg-white/5'}`} />
              <div className="relative flex items-center justify-between">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${r.dark ? 'bg-black/10' : 'bg-white/15'} ${text}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${r.dark ? 'bg-black/10 text-[#4a2c00]' : 'bg-white/15 text-white'}`}>
                  {r.tag}
                </span>
              </div>
              <div className="relative">
                <div className={`flex items-center gap-1 text-[17px] font-bold leading-tight ${text}`}>
                  {r.title}
                  <ArrowUpRight className="h-4 w-4 opacity-0 transition group-hover:opacity-100" />
                </div>
                <p className={`mt-1 text-xs leading-snug ${sub}`}>{r.subtitle}</p>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
