import { resume } from '../data/resume';

export type TermLine = { text: string; href?: string; tone?: 'ok' | 'warn' | 'muted' };
export type TermOutput = { lines: TermLine[]; navigate?: string; clear?: boolean; toggleTheme?: boolean; build?: boolean };

export const COMMANDS = ['help', 'whoami', 'work', 'blog', 'writing', 'play', 'resume', 'contact', 'theme', 'build', 'subscribe', 'clear'] as const;

const ROUTES: Record<string, [string, string]> = {
  work: ['/work/', 'opening ./work …'],
  blog: ['/blog/', 'opening ./writing …'],
  writing: ['/blog/', 'opening ./writing …'],
  play: ['/play/', 'opening ./play …'],
  resume: ['/resume/', 'opening ./resume …'],
  subscribe: ['/subscribe/', 'opening ./subscribe …'],
};

export function runCommand(input: string): TermOutput {
  const cmd = input.trim().split(/\s+/)[0]?.toLowerCase() ?? '';
  if (!cmd) return { lines: [] };
  if (cmd in ROUTES) {
    const [url, msg] = ROUTES[cmd];
    return { lines: [{ text: msg, tone: 'muted' }], navigate: url };
  }
  switch (cmd) {
    case 'help':
      return {
        lines: [
          { text: 'available commands:' },
          { text: '  whoami    who is this', tone: 'muted' },
          { text: '  work      case studies', tone: 'muted' },
          { text: '  blog      writing (alias: writing)', tone: 'muted' },
          { text: '  play      mini-games', tone: 'muted' },
          { text: '  resume    full resume + PDF', tone: 'muted' },
          { text: '  contact   email and linkedin', tone: 'muted' },
          { text: '  theme     toggle light / dark', tone: 'muted' },
          { text: '  build     watch an agent build this page', tone: 'muted' },
          { text: '  subscribe new articles by email', tone: 'muted' },
          { text: '  clear     clear the screen', tone: 'muted' },
        ],
      };
    case 'whoami':
      return {
        lines: [
          { text: `${resume.name}, Senior AI Engineer at Red Hat, Bengaluru.` },
          { text: 'Agent platforms, MCP registries, eval harnesses, guardrails.', tone: 'muted' },
          { text: 'Previously Comcast. M.Tech, BITS Pilani.', tone: 'muted' },
          { text: 'try: work, blog, play', tone: 'ok' },
        ],
      };
    case 'contact':
      return {
        lines: [
          { text: resume.email, href: `mailto:${resume.email}` },
          { text: 'linkedin.com/in/alenjoses-aiml-engineer', href: resume.linkedin },
        ],
      };
    case 'theme':
      return { lines: [{ text: 'toggled theme', tone: 'muted' }], toggleTheme: true };
    case 'build':
      return { lines: [{ text: 'building this page …', tone: 'muted' }], build: true };
    case 'clear':
      return { lines: [], clear: true };
    default:
      return { lines: [{ text: `command not found: ${cmd}. Try "help".`, tone: 'warn' }] };
  }
}

export function completeCommand(prefix: string): string | null {
  const p = prefix.trim().toLowerCase();
  if (!p) return null;
  const hits = COMMANDS.filter((c) => c.startsWith(p));
  return hits.length === 1 ? hits[0] : null;
}
