import { forumFor } from '#lib/server/forum.ts';
import { getWiki, wikiConfigured } from '#lib/server/wiki.ts';
import { forumCategories, groupsConfigured, latestTopics, listGroups } from '#lib/server/working-groups.ts';
import type { ForumRow } from '#lib/forum-people.ts';
import type { PageServerLoad } from './$types';

/** The Atmosphere forum's latest threads whose last activity falls within this page of Colibri threads, as
 *  Index rows. Its Latest page only goes back so far, so older Index pages may show fewer of them. */
async function forumRows(newest: number, oldest: number): Promise<ForumRow[]> {
	if (!groupsConfigured()) return [];
	try {
		const [topics, groups, cats] = await Promise.all([latestTopics(), listGroups(), forumCategories()]);
		return topics.flatMap((t) => {
			const at = Date.parse(t.lastAt);
			const cat = cats.get(t.categoryId);
			if (!cat || at > newest || at <= oldest) return [];
			const g = groups.find((g) => g.id === t.categoryId);
			return [{
				id: t.id, title: t.title, lastAt: t.lastAt, posts: t.posts, closed: t.closed, people: t.people,
				href: g ? `/groups/${g.slug}/${t.id}` : `/forum/${t.id}`,
				category: { name: cat.name, href: g ? `/groups/${g.slug}` : cat.url, external: !g }
			}];
		});
	} catch {
		return []; // the forum being down shouldn't take the Index with it
	}
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const forum = forumFor(locals);
	if (!forum) return { threads: [], cursor: undefined, people: {}, faces: {}, starters: [], forum: [] };
	// "New here?" in the grey strip: the wiki's welcome pages, where it has them.
	const starters = wikiConfigured()
		? getWiki().then((w) => w.pages.filter((p) => /^(home|getting-started|welcome|code-of-conduct|faq)$/.test(p.slug)).map((p) => ({ slug: p.slug, title: p.title })), () => [])
		: Promise.resolve([]);
	const cursor = url.searchParams.get('cursor') ?? undefined;
	const page = await forum.listThreads({ cursor });
	const times = page.threads.map((t) => Date.parse(t.lastActivityAt));
	// The first page takes everything newer than its oldest thread; the last takes everything older than its newest.
	const newest = cursor && times.length ? Math.max(...times) : Infinity;
	const oldest = page.cursor && times.length ? Math.min(...times) : -Infinity;
	const rows = forumRows(newest, oldest);
	const faces = Object.fromEntries(page.threads.map((t) => [t.space, forum.facesOf(t)]));
	const people = await forum.getProfiles(Object.values(faces).flat());
	return { threads: page.threads, cursor: page.cursor, people, faces, starters: await starters, forum: await rows };
};
