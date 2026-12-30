// Working groups, a prototype. They will be Atmosphere Groups, but too few people are on those yet, so for
// now they are the working groups of the Atmosphere's Discourse forum, read through its public JSON API:
// the subcategories of its Working Groups category, and Lexicon Community with its working subcategories.
// Member counts come from the forum's groups where a working group has one; elsewhere the page counts the
// people posting. Nothing is written back.
import { WORKING_GROUPS } from '$app/env/private';
import { cached } from './xrpc.ts';
import { renderMarkdown } from './markdown.ts';
import { emojiByName } from '#lib/emoji.ts';

export const groupsConfigured = () => !!WORKING_GROUPS;
const base = () => WORKING_GROUPS!.replace(/\/+$/, '');

/** Which categories count as working groups: every subcategory of these parents, minus a few that aren't
 *  groups, plus these categories themselves. */
const PARENTS = ['wg', 'lexicon-community'];
const SKIP = new Set(['lexicon-community-templates', 'lc-faq']);
const ALSO = ['lexicon-community'];
/** The forum's member groups behind some working groups, by category slug. */
const MEMBER_GROUPS: Record<string, string> = { privatedatawg: 'PrivateDataWG', 'games-wg': 'gameswg', 'books-wg': 'BooksWG' };
/** Better blurbs where the forum's own is empty or only a welcome line. */
const BLURBS: Record<string, string> = {
	'community-standards-wg': 'Shared conventions for groups and communities on atproto: membership, roles, moderation hand-offs and how community records are structured, so forums, chats and feeds can interoperate cleanly.',
	'attested-network': 'Exploring attestations as a building block: signed statements one account makes about another, from verification badges to credentials, and how apps can discover, display and decide to trust them.',
	crdts: 'Collaborative editing on atproto using CRDTs: how documents that many people edit together are stored, synced and merged across repos.'
};

export interface Person { username: string; name?: string; avatar?: string }
export interface WorkingGroup { id: number; slug: string; name: string; blurb: string; topicCount: number; color?: string; memberGroup?: string; url: string }
export interface TopicRow { id: number; slug: string; title: string; posts: number; likes: number; lastAt: string; pinned: boolean; closed: boolean; people: Person[] }

async function get<T>(path: string): Promise<T> {
	const res = await fetch(`${base()}${path}`, { headers: { accept: 'application/json' }, redirect: 'follow' });
	if (!res.ok) throw new Error(`The forum answered ${res.status} for ${path}`);
	return res.json() as Promise<T>;
}

const avatarOf = (template?: string) =>
	template ? (template.startsWith('http') ? '' : base()) + template.replace('{size}', '48') : undefined;

interface Cat { id: number; slug: string; name: string; description_text?: string; topic_count: number; color?: string; read_restricted?: boolean; subcategory_list?: Cat[] }

/** The working groups, in the forum's order. Cached for ten minutes. */
export function listGroups(): Promise<WorkingGroup[]> {
	return cached(`wg:list:${base()}`, 600_000, async () => {
		const { category_list } = await get<{ category_list: { categories: Cat[] } }>('/categories.json?include_subcategories=true');
		const out: WorkingGroup[] = [];
		const add = (c: Cat) => {
			if (c.read_restricted || SKIP.has(c.slug) || out.some((g) => g.id === c.id)) return;
			const own = (c.description_text ?? '').trim();
			out.push({
				id: c.id, slug: c.slug, name: c.name, topicCount: c.topic_count, color: c.color ? `#${c.color}` : undefined,
				blurb: BLURBS[c.slug] ?? (own.length > 40 && !/^welcome to/i.test(own) ? own : own || 'A working group on the Atmosphere forum.'),
				memberGroup: MEMBER_GROUPS[c.slug], url: `${base()}/c/${c.slug}/${c.id}`
			});
		};
		for (const parent of category_list.categories.filter((c) => PARENTS.includes(c.slug))) {
			if (ALSO.includes(parent.slug)) add(parent);
			for (const sub of parent.subcategory_list ?? []) add(sub);
		}
		return out;
	});
}

/** Every public category on the forum, subcategories included, by id. Cached for ten minutes. */
export function forumCategories(): Promise<Map<number, { id: number; slug: string; name: string; url: string }>> {
	return cached(`wg:cats:${base()}`, 600_000, async () => {
		const { category_list } = await get<{ category_list: { categories: Cat[] } }>('/categories.json?include_subcategories=true');
		const out = new Map<number, { id: number; slug: string; name: string; url: string }>();
		const add = (c: Cat) => { if (!c.read_restricted) out.set(c.id, { id: c.id, slug: c.slug, name: c.name, url: `${base()}/c/${c.slug}/${c.id}` }); };
		for (const c of category_list.categories) { add(c); for (const sub of c.subcategory_list ?? []) add(sub); }
		return out;
	});
}

export interface LatestTopic extends TopicRow { categoryId: number }

/** The forum's latest topics across every category, the way its Latest page lists them (50, newest activity
 *  first, pinned ones and category "About" topics left out). Cached for two minutes. */
export function latestTopics(): Promise<LatestTopic[]> {
	return cached(`wg:latest:${base()}`, 120_000, async () => {
		const body = await get<{ users: ListUser[]; topic_list: { topics: (ListTopic & { pinned_globally?: boolean })[] } }>('/latest.json?per_page=50');
		const users = new Map(body.users.map((u) => [u.id, { username: u.username, name: u.name || undefined, avatar: avatarOf(u.avatar_template) }]));
		return body.topic_list.topics
			.filter((t) => t.visible && !t.pinned && !t.pinned_globally && !/^about the /i.test(t.title))
			.map((t) => ({
				id: t.id, slug: t.slug, title: t.title, posts: t.posts_count, likes: t.like_count, lastAt: t.last_posted_at,
				pinned: false, closed: t.closed, categoryId: t.category_id, people: t.posters.flatMap((p) => users.get(p.user_id) ?? []).slice(0, 5)
			}));
	});
}

export async function getGroup(slug: string) {
	return (await listGroups()).find((g) => g.slug === slug);
}

/** Member counts and a few faces, for the working groups backed by a forum group. */
export function groupMembers(name: string) {
	return cached(`wg:members:${base()}:${name}`, 600_000, async () => {
		const body = await get<{ members: { username: string; name?: string; avatar_template?: string }[]; meta: { total: number } }>(`/groups/${encodeURIComponent(name)}/members.json?limit=12`);
		return { total: body.meta.total, people: body.members.map((m) => ({ username: m.username, name: m.name || undefined, avatar: avatarOf(m.avatar_template) })) };
	});
}

interface ListUser { id: number; username: string; name?: string; avatar_template?: string }
interface ListTopic { id: number; slug: string; title: string; posts_count: number; like_count: number; last_posted_at: string; pinned: boolean; closed: boolean; visible: boolean; category_id: number; posters: { user_id: number }[] }

/** A working group's latest topics (the forum's first page, 30). Cached for two minutes. */
export function groupTopics(g: WorkingGroup): Promise<TopicRow[]> {
	return cached(`wg:topics:${base()}:${g.id}`, 120_000, async () => {
		const body = await get<{ users: ListUser[]; topic_list: { topics: ListTopic[] } }>(`/c/${g.id}.json`);
		const users = new Map(body.users.map((u) => [u.id, { username: u.username, name: u.name || undefined, avatar: avatarOf(u.avatar_template) }]));
		return body.topic_list.topics
			.filter((t) => t.visible && t.category_id === g.id && !/^about the /i.test(t.title))
			.map((t) => ({
				id: t.id, slug: t.slug, title: t.title, posts: t.posts_count, likes: t.like_count, lastAt: t.last_posted_at,
				pinned: t.pinned, closed: t.closed, people: t.posters.flatMap((p) => users.get(p.user_id) ?? []).slice(0, 5)
			}));
	});
}

interface RawPost { id: number; username: string; name?: string; avatar_template?: string; created_at: string; post_number: number; reply_to_post_number: number | null; raw?: string; hidden?: boolean; deleted_at?: string | null; post_type: number; actions_summary?: { id: number; count?: number }[]; like_count?: number }

/** A topic and its first posts (the forum's first page, 20), each rendered from its markdown. Cached for two minutes. */
export function getTopic(id: number) {
	return cached(`wg:topic:${base()}:${id}`, 120_000, async () => {
		const t = await get<{ id: number; slug: string; title: string; posts_count: number; category_id: number; post_stream: { posts: RawPost[] } }>(`/t/${id}.json?include_raw=true`);
		const posts = await Promise.all(
			t.post_stream.posts
				.filter((p) => p.post_type === 1 && !p.hidden && !p.deleted_at)
				.map(async (p) => ({
					id: p.id, number: p.post_number, replyTo: p.reply_to_post_number ?? undefined, at: p.created_at,
					author: { username: p.username, name: p.name || undefined, avatar: avatarOf(p.avatar_template) } satisfies Person,
					likes: p.like_count ?? p.actions_summary?.find((a) => a.id === 2)?.count ?? 0,
					html: renderMarkdown(await emojify(fromBBCode(p.raw ?? '')), (s) => `#${s}`)
				}))
		);
		return { id: t.id, slug: t.slug, title: t.title, total: t.posts_count, categoryId: t.category_id, url: `${base()}/t/${t.slug}/${t.id}`, posts };
	});
}

/** Discourse's [quote="name, post:3, topic:9"]…[/quote] as a markdown quote, and its [details=…] blocks opened out. */
function fromBBCode(md: string) {
	return md
		.replace(/\[quote(?:="([^",\]]*)[^\]]*")?\]\s*([\s\S]*?)\s*\[\/quote\]/g, (_, who: string | undefined, body: string) =>
			`\n${who ? `> **${who}:**\n>\n` : ''}${body.split('\n').map((l) => `> ${l}`).join('\n')}\n`)
		.replace(/\[details(?:="([^"]*)")?\]/g, (_, title?: string) => (title ? `\n**${title}**\n` : '\n'))
		.replace(/\[\/details\]/g, '\n');
}

/** Discourse's :shortcode: emoji as the emoji themselves; ones it doesn't know stay as typed. */
async function emojify(md: string) {
	const names = [...new Set([...md.matchAll(/:([a-z0-9_+-]+):/g)].map((m) => m[1]))];
	if (!names.length) return md;
	const found = new Map(await Promise.all(names.map(async (n) => [n, await emojiByName(n)] as const)));
	return md.replace(/:([a-z0-9_+-]+):/g, (all, n: string) => found.get(n) ?? all);
}
