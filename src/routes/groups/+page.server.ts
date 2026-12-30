import { error } from '@sveltejs/kit';
import { groupsConfigured, listGroups } from '#lib/server/working-groups.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => {
	if (!groupsConfigured()) error(404, 'Not found');
	return {
		groups: listGroups().map(({ threads, ...g }) => ({ ...g, threadCount: threads.length, lastAt: threads[0]?.lastAt }))
	};
};
