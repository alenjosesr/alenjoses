import { POSTS } from './posts';

export const ALL_ROUTES = ['/', '/work/', '/work/art-triage-agent/', '/blog/', ...POSTS.map((slug) => `/blog/${slug}/`), '/resume/', '/play/', '/play/spot-the-injection/', '/play/lost-page/', '/does-not-exist'];
