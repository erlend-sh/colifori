import { error, redirect } from '@sveltejs/kit';
import { getGroup, getTopic, groupsConfigured, listGroups } from '#lib/server/working-groups.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!groupsConfigured() || !/^\d+$/.test(params.id)) error(404, 'Not found');
	const [group, topic] = await Promise.all([
		getGroup(params.slug),
		getTopic(+params.id).catch(() => error(404, 'No such thread'))
	]);
	if (!group) error(404, 'No such working group');
	// A thread moved to another working group is shown under that one.
	if (topic.categoryId !== group.id) {
		const other = (await listGroups()).find((g) => g.id === topic.categoryId);
		if (other) redirect(301, `/groups/${other.slug}/${topic.id}`);
		error(404, 'No such thread in this working group');
	}
	return { group: { slug: group.slug, name: group.name }, topic };
};
