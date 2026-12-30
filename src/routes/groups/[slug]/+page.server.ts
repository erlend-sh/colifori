import { error } from '@sveltejs/kit';
import { getGroup, groupMembers, groupTopics, groupsConfigured } from '#lib/server/working-groups.ts';
import { groupBoard } from '#lib/server/group-board.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	if (!groupsConfigured()) error(404, 'Not found');
	const group = await getGroup(params.slug).catch((e) => error(502, `The forum couldn't be read: ${e.message}`));
	if (!group) error(404, 'No such working group');
	const [topics, members] = await Promise.all([
		groupTopics(group).catch((e) => error(502, `The forum couldn't be read: ${e.message}`)),
		group.memberGroup ? groupMembers(group.memberGroup).catch(() => undefined) : undefined
	]);
	// Without a member group, the people posting stand in for its members.
	const posting = [...new Map(topics.flatMap((t) => t.people).map((p) => [p.username, p])).values()];
	return { group, topics, members, posting, board: await groupBoard(group.slug, topics) };
};
