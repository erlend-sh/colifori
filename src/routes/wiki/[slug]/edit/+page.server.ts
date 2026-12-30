import { error } from '@sveltejs/kit';
import { getWiki, wikiConfigured } from '#lib/server/wiki.ts';
import { XrpcError } from '#lib/server/xrpc.ts';
import type { PageServerLoad } from './$types';

// A page's markdown, for the editor. Saving isn't built yet, so nothing is written back.
export const load: PageServerLoad = async ({ params }) => {
	if (!wikiConfigured()) error(404, 'Not found');
	const wiki = await getWiki().catch((e) => {
		if (e instanceof XrpcError) error(502, `The wiki couldn't be read: ${e.message}`);
		throw e;
	});
	const found = wiki.pages.find((p) => p.slug === params.slug);
	if (!found) error(404, 'This page is not in the wiki');
	const { content, ...page } = found;
	return {
		wiki: { name: wiki.name, url: wiki.url },
		page,
		markdown: (content ?? '').replace(/^\s+/, ''),
		pages: wiki.pages.filter((p) => !p.slug.startsWith('_')).map((p) => ({ slug: p.slug, title: p.title }))
	};
};
