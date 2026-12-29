import { error } from '@sveltejs/kit';
import { eventsConfigured, getEvents } from '#lib/server/events.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	if (!eventsConfigured()) error(404, 'Not found');
	const { source, events } = await getEvents().catch((e) => error(502, `The events page answered: ${e instanceof Error ? e.message : e}`));
	// Upcoming (or still going) within the next year, and the last two weeks' for a short look back.
	// Events further out, mostly yearly repeats listed years ahead, are only counted.
	const now = Date.now(), since = now - 14 * 864e5, until = now + 365 * 864e5;
	const ends = (e: (typeof events)[number]) => Date.parse(e.endsAt ?? e.startsAt);
	return {
		source,
		upcoming: events.filter((e) => ends(e) >= now && Date.parse(e.startsAt) <= until),
		later: events.filter((e) => Date.parse(e.startsAt) > until).length,
		recent: events.filter((e) => ends(e) < now && Date.parse(e.startsAt) >= since).reverse(),
		now
	};
};
