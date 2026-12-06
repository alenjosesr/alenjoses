export type GameEntry = { slug: string; title: string; pitch: string; href: string; thumb: string };

export const games: GameEntry[] = [
  {
    slug: 'spot-the-injection',
    title: 'Spot the Injection',
    pitch: 'Be the guardrail. Flag the tool outputs, emails and pages hiding a prompt injection before the agent acts.',
    href: '/play/spot-the-injection/',
    thumb: '/play/spot-the-injection.svg',
  },
  {
    slug: 'lost-page',
    title: 'Lost Page',
    pitch: 'A request got lost on its way to the server. Keep it flying through the grid and dodge the corrupted blocks.',
    href: '/play/lost-page/',
    thumb: '/play/lost-page.svg',
  },
];
