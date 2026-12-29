// Events: meetups, calls and conferences across the Atmosphere, as listed on
// atmosphere.community/events, which gathers community.lexicon.calendar.event
// records from Smoke Signal, OpenMeet and others. That page has no feed, so the
// forum reads its event cards, whose markup carries the start and end times as
// data attributes. If the markup changes, the page shows no events rather than
// breaking.
import { EVENTS_SOURCE } from '$app/env/private';
import { cached } from './xrpc.ts';

export const eventsConfigured = () => !!EVENTS_SOURCE;

export interface Event {
	/** The event's own page, on Smoke Signal, OpenMeet or elsewhere. */
	url: string;
	name: string;
	startsAt: string;
	endsAt?: string;
	description?: string;
	/** "Online", "In person" or a place name. */
	location?: string;
	/** Who listed it. */
	by?: { handle: string; avatar?: string };
}

export interface Events {
	/** The page the events come from. */
	source: string;
	events: Event[];
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function text(htmlText: string | undefined) {
	if (!htmlText) return undefined;
	const t = htmlText
		.replace(/<[^>]+>/g, '')
		.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e: string) =>
			e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (entities[e.toLowerCase()] ?? m)
		)
		.replace(/\s+/g, ' ')
		.trim();
	return t || undefined;
}

export function parseEvents(page: string): Event[] {
	const out = new Map<string, Event>();
	for (const [card] of page.matchAll(/<article class="event-card[\s\S]*?<\/article>/g)) {
		const startsAt = /data-event-starts-at="([^"]+)"/.exec(card)?.[1];
		const title = /class="event-card__name[^"]*"[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/.exec(card);
		if (!startsAt || !title || Number.isNaN(Date.parse(startsAt))) continue;
		const url = text(title[1])!;
		if (!/^https?:\/\//.test(url) || out.has(url)) continue;
		const endsAt = /data-event-ends-at="([^"]+)"/.exec(card)?.[1];
		const handle = text(/class="event-card__source-handle"[^>]*>([\s\S]*?)<\/a>/.exec(card)?.[1])?.replace(/^@/, '');
		const avatar = /class="event-card__source-avatar" src="([^"]+)"/.exec(card)?.[1];
		out.set(url, {
			url,
			name: text(title[2]) ?? 'Untitled event',
			startsAt,
			endsAt: endsAt && !Number.isNaN(Date.parse(endsAt)) ? endsAt : undefined,
			description: text(/class="event-card__desc"[^>]*>([\s\S]*?)<\/p>/.exec(card)?.[1]),
			location: text(/class="event-card__location"[^>]*>[\s\S]*?<\/svg>\s*<span[^>]*>([\s\S]*?)<\/span>/.exec(card)?.[1]),
			by: handle ? { handle, avatar: avatar && /^https:\/\//.test(avatar) ? text(avatar) : undefined } : undefined
		});
	}
	return [...out.values()].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
}

/** Every event on the source page, soonest first. Cached for half an hour. */
export function getEvents(): Promise<Events> {
	const source = EVENTS_SOURCE!;
	return cached(`events:${source}`, 30 * 60_000, async () => {
		const res = await fetch(source, { headers: { accept: 'text/html' } });
		if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
		return { source, events: parseEvents(await res.text()) };
	});
}
