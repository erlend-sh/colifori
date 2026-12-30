import { error } from '@sveltejs/kit';
import { getGroup, groupsConfigured } from '#lib/server/working-groups.ts';
import { renderMarkdown } from '#lib/server/markdown.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const group = groupsConfigured() ? getGroup(params.slug) : undefined;
	const thread = group?.threads.find((t) => String(t.id) === params.id);
	if (!group || !thread) error(404, 'No such thread');
	// Posts the snapshot kept in full are Discourse's markdown; its heading anchors (#p-4696-…-1) came along in the text.
	const posts = thread.posts.map(({ text, ...p }) => ({
		...p,
		html: text ? renderMarkdown(text.replace(/#p-\d+-[\w-]*?-\d+(?![\d-])/g, ''), (s) => `#${s}`) : undefined
	}));
	return { group: { slug: group.slug, name: group.name }, thread: { ...thread, posts } };
};
