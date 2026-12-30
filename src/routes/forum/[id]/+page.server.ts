import { error, redirect } from '@sveltejs/kit';
import { forumCategories, getTopic, groupsConfigured, listGroups } from '#lib/server/working-groups.ts';
import type { PageServerLoad } from './$types';

/** A thread from the Atmosphere forum that the Index lists. One in a working group is shown under it;
 *  any other is shown here, under its forum category. */
export const load: PageServerLoad = async ({ params }) => {
	if (!groupsConfigured() || !/^\d+$/.test(params.id)) error(404, 'Not found');
	const topic = await getTopic(+params.id).catch(() => error(404, 'No such thread'));
	const group = (await listGroups()).find((g) => g.id === topic.categoryId);
	if (group) redirect(307, `/groups/${group.slug}/${topic.id}`);
	const category = (await forumCategories()).get(topic.categoryId);
	if (!category) error(404, 'No such thread');
	return { topic, category: { name: category.name, url: category.url } };
};
