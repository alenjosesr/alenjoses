// Public projects on the home page. Licences are read from each repo's LICENSE file.
// `article` is shown only once that post is published, so a link never points at a missing page.
import type { BrandIcon } from './brand-icons';

export interface ProjectLink { label: string; href: string; icon?: BrandIcon }
export interface Project {
  name: string;
  summary: string;
  language: string;
  licence: string;
  openSource: boolean;
  links: ProjectLink[];
  article?: string;
}

export const projects: Project[] = [
  {
    name: 'falsifiable',
    summary: 'Proves the tests your AI agent wrote fail without its change: runs them on the code before and after. Claude Code plugin and CLI.',
    language: 'Python',
    licence: 'Apache-2.0',
    openSource: true,
    links: [
      { label: 'GitHub', href: 'https://github.com/alenjosesr/falsifiable', icon: 'github' },
      { label: 'PyPI', href: 'https://pypi.org/project/falsifiable/', icon: 'pypi' },
    ],
    article: 'tests-that-prove-nothing',
  },
  {
    name: 'mcp-gateway',
    summary: 'One address for all your MCP servers: approved tools only, signed in for every app. Registry, gateway and admin UI.',
    language: 'Python',
    licence: 'Apache-2.0',
    openSource: true,
    links: [
      { label: 'GitHub', href: 'https://github.com/alenjosesr/mcp-gateway', icon: 'github' },
      { label: 'Docs', href: 'https://alenjosesr.github.io/mcp-gateway/', icon: 'docs' },
    ],
    article: 'mcp-registry-and-gateway',
  },
  {
    name: 'lend',
    summary: "Your Mac's connection, VPN included, on your phone. Scan a code, check two words, change one Wi-Fi setting.",
    language: 'Python',
    licence: 'Apache-2.0',
    openSource: true,
    links: [
      { label: 'GitHub', href: 'https://github.com/alenjosesr/lend', icon: 'github' },
      { label: 'PyPI', href: 'https://pypi.org/project/lend/', icon: 'pypi' },
      { label: 'Docs', href: 'https://alenjosesr.github.io/lend/', icon: 'docs' },
    ],
    article: 'phone-on-your-macs-vpn',
  },
  {
    name: 'tellframe',
    summary: 'A studio template for Shorts and Reels: your AI agent plans the video, checks its facts, looks at its own frames and renders it.',
    language: 'TypeScript',
    licence: 'Apache-2.0',
    openSource: true,
    links: [
      { label: 'GitHub', href: 'https://github.com/alenjosesr/tellframe', icon: 'github' },
      { label: 'Docs', href: 'https://alenjosesr.github.io/tellframe/', icon: 'docs' },
    ],
    article: 'how-to-make-videos-with-claude',
  },
  {
    name: 'meme',
    summary: 'Illustrated macOS desktop companions with eye breaks, focus sessions, and multi-display play.',
    language: 'Swift',
    licence: 'free for personal use',
    openSource: false,
    links: [
      { label: 'GitHub', href: 'https://github.com/alenjosesr/meme', icon: 'github' },
      { label: 'Download for Mac', href: 'https://github.com/alenjosesr/meme/releases/latest', icon: 'apple' },
    ],
  },
];
