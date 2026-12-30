import { error } from '@sveltejs/kit';
import { groupMembers, groupsConfigured, listGroups } from '#lib/server/working-groups.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!groupsConfigured()) error(404, 'Not found');
	const groups = await listGroups().catch((e) => error(502, `The forum couldn't be read: ${e.message}`));
	const members = await Promise.all(groups.map((g) => (g.memberGroup ? groupMembers(g.memberGroup).then((m) => m.total, () => undefined) : undefined)));
	return { groups: groups.map((g, i) => ({ ...g, members: members[i] })), forum: new URL(groups[0]?.url ?? 'https://discourse.atmosphere.community').origin };
};
