// The forum's docs: a lichen.wiki wiki. A wiki is a `wiki.lichen.wiki` record
// in its owner's repo. Its contributors are `wiki.lichen.membership` records
// there, and each page is a `wiki.lichen.note` in its author's repo, with its
// latest text in a `wiki.lichen.noteSnapshot` of the same key. All of it is
// public, so it is read straight from the repos, with no account.
import { LICHEN_WIKI } from '$app/env/private';
import { resolvePds } from './reader.ts';
import { cached, json, query } from './xrpc.ts';
import { renderMarkdown } from './markdown.ts';

const SITE = 'https://lichen.wiki';

export const wikiConfigured = () => !!LICHEN_WIKI?.startsWith('at://');

const pdsOf = (did: string) => cached(`host:${did}`, 3_600_000, () => resolvePds(did));

/** A DID's handle, from its DID document; the DID itself if it has none. */
const handleOf = (did: string) =>
	cached(`host:handle:${did}`, 3_600_000, async () => {
		const url = did.startsWith('did:web:') ? `https://${did.slice(8)}/.well-known/did.json` : `https://plc.directory/${did}`;
		const doc = await json(await fetch(url));
		const aka = (doc.alsoKnownAs as string[] | undefined)?.find((a) => a.startsWith('at://'));
		return aka ? aka.slice(5) : did;
	});

interface Rec<T> { uri: string; value: T }

/** Every record of a collection in a repo, up to 1000. */
async function listAll<T>(did: string, collection: string): Promise<Rec<T>[]> {
	const pds = await pdsOf(did);
	const out: Rec<T>[] = [];
	let cursor: string | undefined;
	do {
		const body = await json(
			await fetch(`${pds}/xrpc/com.atproto.repo.listRecords?${query({ repo: did, collection, limit: 100, cursor })}`)
		);
		out.push(...(body.records ?? []));
		cursor = body.records?.length ? body.cursor : undefined;
	} while (cursor && out.length < 1000);
	return out;
}

export interface WikiPage {
	slug: string;
	title: string;
	url: string;
	author: string;
	/** The first words of its latest text, as plain text. */
	excerpt?: string;
	/** Its latest text, as markdown. */
	content?: string;
	updatedAt?: string;
	/** Everyone who has saved a version of it, latest first, and how many versions in all. */
	contributors: string[];
	edits: number;
}

export interface Wiki {
	name: string;
	description?: string;
	url: string;
	pages: WikiPage[];
}

interface WikiRecord { name: string; description?: string }
interface NoteRecord { slug: string; title: string; wikiRef: string; createdAt?: string }
interface SnapshotRecord { slug: string; title?: string; content?: string; noteRef?: string; wikiRef: string; createdAt?: string }
interface MembershipRecord { wikiRef: string; memberDid: string }

/** Markdown to a one-line plain-text excerpt. */
function excerpt(md?: string) {
	const text = (md ?? '')
		.replace(/^#{1,6}\s+.*$/m, '') // a leading heading repeats the title
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '')
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[`*_>#~|-]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
	return text ? (text.length > 160 ? text.slice(0, 157).trimEnd() + '…' : text) : undefined;
}

/** The wiki and its pages: Home first, then by title. Cached for a minute. */
export function getWiki(): Promise<Wiki> {
	const ref = LICHEN_WIKI!;
	return cached(`wiki:${ref}`, 60_000, async () => {
		const [owner, , rkey] = ref.slice(5).split('/');
		const pds = await pdsOf(owner);
		const [wiki, memberships, handle] = await Promise.all([
			json(await fetch(`${pds}/xrpc/com.atproto.repo.getRecord?${query({ repo: owner, collection: 'wiki.lichen.wiki', rkey })}`)),
			listAll<MembershipRecord>(owner, 'wiki.lichen.membership'),
			handleOf(owner)
		]);
		const authors = [...new Set([owner, ...memberships.filter((m) => m.value.wikiRef === ref).map((m) => m.value.memberDid)])];
		const base = `${SITE}/@${handle}/${rkey}`;

		const perAuthor = await Promise.all(
			authors.map(async (did) => {
				const [notes, snaps] = await Promise.all([
					listAll<NoteRecord>(did, 'wiki.lichen.note').catch(() => []),
					listAll<SnapshotRecord>(did, 'wiki.lichen.noteSnapshot').catch(() => [])
				]);
				return { did, notes: notes.filter((n) => n.value.wikiRef === ref), snaps: snaps.filter((s) => s.value.wikiRef === ref) };
			})
		);

		// The newest snapshot of each page, whoever wrote it.
		const latest = new Map<string, SnapshotRecord>();
		for (const { snaps } of perAuthor)
			for (const { value: s } of snaps) {
				const prev = latest.get(s.slug);
				if (!prev || (s.createdAt ?? '') > (prev.createdAt ?? '')) latest.set(s.slug, s);
			}

		// Who saved each page's versions, latest first.
		const history = new Map<string, { did: string; at: string }[]>();
		for (const { did, snaps } of perAuthor)
			for (const { value: s } of snaps) {
				const list = history.get(s.slug) ?? [];
				list.push({ did, at: s.createdAt ?? '' });
				history.set(s.slug, list);
			}

		const pages = new Map<string, WikiPage>();
		for (const { did, notes } of perAuthor)
			for (const { value: n } of notes) {
				if (pages.has(n.slug)) continue;
				const snap = latest.get(n.slug);
				const content = withoutFrontMatter(snap?.content);
				pages.set(n.slug, {
					slug: n.slug,
					title: snap?.title || n.title || n.slug,
					url: `${base}/${encodeURIComponent(n.slug)}`,
					author: did,
					excerpt: excerpt(content),
					content,
					updatedAt: snap?.createdAt ?? n.createdAt,
					...contributorsOf(history.get(n.slug), did)
				});
			}

		const list = [...pages.values()].sort((a, b) =>
			a.slug === 'home' ? -1 : b.slug === 'home' ? 1 : a.title.localeCompare(b.title)
		);
		return { name: wiki.value.name, description: wiki.value.description, url: base, pages: list };
	});
}

function contributorsOf(versions: { did: string; at: string }[] = [], creator: string) {
	const latest = versions.toSorted((a, b) => b.at.localeCompare(a.at));
	return { contributors: [...new Set([...latest.map((v) => v.did), creator])], edits: Math.max(versions.length, 1) };
}

export interface Contributor { did: string; handle: string; displayName?: string; avatar?: string }

/** Names and avatars for a page's contributors, from their Bluesky profiles where they have one. */
function contributorProfiles(dids: string[]): Promise<Contributor[]> {
	const list = dids.slice(0, 25);
	return cached(`wiki:people:${list.join(',')}`, 3_600_000, async () => {
		const found = new Map<string, Contributor>();
		const res = await fetch(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfiles?${list.map((d) => `actors=${encodeURIComponent(d)}`).join('&')}`).catch(() => null);
		if (res?.ok) for (const p of (await res.json()).profiles ?? []) found.set(p.did, { did: p.did, handle: p.handle, displayName: p.displayName, avatar: p.avatar });
		return Promise.all(list.map(async (did) => found.get(did) ?? { did, handle: await handleOf(did).catch(() => did) }));
	});
}

/** One page, with its text as safe HTML. A heading that only repeats the title is dropped. */
export async function getWikiPage(slug: string) {
	const wiki = await getWiki();
	const page = wiki.pages.find((p) => p.slug === slug);
	if (!page) return undefined;
	const md = (page.content ?? '').replace(/^\s*#\s+(.+)\n?/, (line, h: string) => (h.trim() === page.title.trim() ? '' : line));
	const slugs = new Set(wiki.pages.map((p) => p.slug));
	const html = renderMarkdown(md, (s) => `/wiki/${encodeURIComponent(s)}`).replace(
		/href="\/[a-z]{2}(?:-[a-z]{2})?\/wiki\/([^"#?]*)(#[^"]*)?"/gi,
		(_, path: string, hash = '') => `href="${oldWikiLink(path, slugs) ?? wiki.url}${hash}"`
	);
	const { content: _, ...rest } = page;
	const contributors = await contributorProfiles(page.contributors).catch(() => []);
	return { wiki: { name: wiki.name, url: wiki.url }, page: rest, html, contributors };
}

/** A page's text without what pages moved from Wiki.js carry: YAML front matter (title, tags, dates…) at the
 *  top, and class tags such as {.is-info} after a paragraph or quote. */
function withoutFrontMatter(md: string | undefined) {
	return md
		?.replace(/^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/, '')
		.replace(/[ \t]*\{\.[\w-]+(?:\s+\.[\w-]+)*\}[ \t]*$/gm, '');
}

// Pages moved from Wiki.js link to each other by their old paths, such as /en/wiki/reference/core-architecture/relay.
// The last part of the path is the page's slug here, give or take a few renames.
const renamed: Record<string, string> = { repositories: 'data-repositories', 'did:plc': 'did-plc', 'event-streams': 'event-stream', collection: 'collections' };
function oldWikiLink(path: string, slugs: Set<string>) {
	const last = decodeURIComponent(path.replace(/\/+$/, '').split('/').pop() ?? '').toLowerCase();
	const slug = slugs.has(last) ? last : renamed[last];
	return slug && slugs.has(slug) ? `/wiki/${encodeURIComponent(slug)}` : undefined;
}
