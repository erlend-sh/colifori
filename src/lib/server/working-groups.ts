// Working groups, a prototype. They will be Atmosphere Groups, but too few people are on those yet, so
// for now the groups and their threads come from a snapshot of the old Atmosphere Discourse forum
// (forum.atmosphere.community, now offline): its Working Groups and Lexicon Community categories, with
// their threads as they stood in October 2026. Member counts are made up, and so are the last three
// groups, which the forum never had. Nothing here is written anywhere.
import { WORKING_GROUPS } from '$app/env/private';
import snapshot from './data/wg-discourse.json';

export const groupsConfigured = () => !!WORKING_GROUPS;

export interface GroupPost {
	/** The poster's Discourse username: an atproto handle for most people, who signed in with atproto. */
	author: string;
	at: string;
	/** The post's text, where the snapshot kept it… */
	text?: string;
	/** …otherwise its first line and a summary. */
	quote?: string;
	summary?: string;
	likes?: number;
	/** The post number it replies to. */
	replyTo?: number;
}
export interface GroupThread { id: number; title: string; posts: GroupPost[]; total: number; lastAt: string }
export interface WorkingGroup { slug: string; name: string; blurb: string; members: number; madeUp?: boolean; threads: GroupThread[] }

const GROUPS: { name: string; blurb: string; members: number; madeUp?: boolean }[] = [
	{ name: 'Lexicon Community', members: 156, blurb: 'General discussion of lexicon design and shared schemas: naming, versioning, and when to reuse an existing lexicon or publish your own. Ask for a review here before you ship a new record type.' },
	{ name: 'ATGeo', members: 34, blurb: "Places, check-ins and maps on atproto. We work on shared lexicons for locations, venues and geodata, so travel, event and local discovery apps can read each other's records instead of starting over." },
	{ name: 'WG Books', members: 27, blurb: 'A shared lexicon for books and reading: works, editions, reviews and reading lists, drafted together by people building reading apps so their records can travel across the whole Atmosphere.' },
	{ name: 'WG Private Data', members: 48, blurb: "Designing how atproto handles data that shouldn't be public: permissioned records, access control and encrypted storage on the PDS. We review proposals, compare prototypes and draft lexicons together." },
	{ name: 'Attested Network', members: 29, blurb: 'Exploring attestations as a building block: signed statements one account makes about another, from verification badges to credentials, and how apps can discover, display and decide to trust them.' },
	{ name: 'WG Community Standards', members: 63, blurb: 'Shared conventions for groups and communities on atproto: membership, roles, moderation hand-offs and how community records are structured, so forums, chats and feeds can interoperate cleanly.' },
	{ name: 'ATP IETF Mailing List', members: 112, blurb: 'Mirror of the IETF atp mailing list, where the protocol is being standardised. Follow drafts, session schedules and working group discussion here.' },
	{ name: 'WG E2EE', members: 37, madeUp: true, blurb: 'End-to-end encrypted messaging for atproto. We compare MLS and other approaches, work through key management across PDSes and devices, and sketch what encrypted DMs and group chats could look like.' },
	{ name: 'WG Games', members: 41, madeUp: true, blurb: 'Lexicons and infrastructure for games on atproto: player profiles, achievements, scores and game records that travel between apps. Builders of games, launchers and trackers are all welcome here.' },
	{ name: 'WG CRDTs on Atproto', members: 22, madeUp: true, blurb: 'Collaborative editing on atproto using CRDTs. How should documents that many people edit together be stored, synced and merged across repos? We share libraries, experiments and lexicon drafts.' }
];

interface SnapPost { u: string; at: string; q?: string | null; s?: string; text?: string; likes?: number; re?: number }
interface SnapThread { id: number; ch: string; title: string; total: number; last: string; posts: SnapPost[] }

const slugOf = (name: string) => name.toLowerCase().replace(/^wg /, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const all: WorkingGroup[] = GROUPS.map((g) => ({
	...g,
	slug: slugOf(g.name),
	threads: (snapshot as SnapThread[])
		.filter((t) => t.ch === g.name)
		.map((t) => ({
			id: t.id,
			title: t.title,
			total: t.total,
			lastAt: t.last,
			posts: t.posts.map((p) => ({ author: p.u, at: p.at, text: p.text, quote: p.q ?? undefined, summary: p.s, likes: p.likes, replyTo: p.re }))
		}))
		.sort((a, b) => b.lastAt.localeCompare(a.lastAt))
}));

export const listGroups = () => all;
export const getGroup = (slug: string) => all.find((g) => g.slug === slug);
