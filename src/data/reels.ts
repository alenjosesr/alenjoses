// Reels shown on /links/, the page behind "link in bio". Newest first: the first one gets the large card.
// Names, summaries, GitHub and article links come from projects.ts.
// New Reel: run scripts/reel-covers.mjs for its images, then add an entry at the top.
export interface Reel {
  /** `name` of the project in projects.ts. Also the card's address: /links/#lend */
  project: string;
  /** The words on the cover. */
  hook: string;
  /** Leave out until the video is posted: the cover then opens the article, which plays the video. */
  youtube?: string;
  /** Main colour of the cover, for the card's edge. */
  tint: string;
}

export const reels: Reel[] = [
  { project: 'tellframe', hook: 'How to make videos with Claude.', youtube: 'https://youtube.com/shorts/c7CE6cfcJ7w', tint: '#b6ff4a' },
  { project: 'falsifiable', hook: '“All tests pass.” So what?', youtube: 'https://youtube.com/shorts/NDjnCnCRCSs', tint: '#b6ff4a' },
  { project: 'mcp-gateway', hook: 'One sentence can hijack your AI agent.', youtube: 'https://youtube.com/shorts/qIBDXbMNga0', tint: '#ff6b57' },
  { project: 'lend', hook: 'Your Mac is on the VPN. Your phone isn’t.', youtube: 'https://youtube.com/shorts/fSAmWPUPBAQ', tint: '#5fe0d2' },
];
