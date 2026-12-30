import { error } from '@sveltejs/kit';
import { getGroup, groupsConfigured } from '#lib/server/working-groups.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const group = groupsConfigured() ? getGroup(params.slug) : undefined;
	if (!group) error(404, 'No such working group');
	const { threads, ...rest } = group;
	return {
		group: rest,
		threads: threads.map((t) => ({
			id: t.id, title: t.title, total: t.total, lastAt: t.lastAt,
			people: [...new Set(t.posts.map((p) => p.author))].slice(0, 5)
		})),
		people: [...new Set(threads.flatMap((t) => t.posts.map((p) => p.author)))]
	};
};
