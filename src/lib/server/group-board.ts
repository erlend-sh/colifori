// The rest of a working group's board, beside its forum threads. Each tile is filled from what exists now:
// the space's wiki pages on the group's subject, events on the atmosphere.community calendar that are the
// group's, and the group's own update threads on the forum. Chat, tasks and links have no source yet, so
// those tiles say what will fill them. The matching here is by hand until groups link their own tools.
import { getEvents, eventsConfigured } from './events.ts';
import { getWiki, wikiConfigured } from './wiki.ts';
import type { TopicRow } from './working-groups.ts';

const BOARD: Record<string, { docs?: string[]; events?: RegExp }> = {
	privatedatawg: { docs: ['data-repositories', 'records', 'collections'], events: /\bspaces\b/i },
	'e2ee-wg': { docs: ['mls', 'signing-keys', 'k256', 'p256'], events: /\be2ee\b|encrypt|\bmls\b/i },
	'attested-network': { docs: ['verification', 'signing-keys'], events: /attest/i },
	'community-standards-wg': { docs: ['community-forum', 'publicpolicy'], events: /atmospheric groups|community standards/i },
	'atp-ietf-list': { docs: ['reference', 'did', 'at-uri'], events: /\bietf\b/i },
	'games-wg': { events: /\bgames?\b/i },
	crdts: { docs: ['records', 'mst'], events: /\bcrdts?\b/i },
	plckeeper: { docs: ['did-plc', 'rotation-keys', 'did', 'handles'], events: /\bplc\b/i },
	'lexicon-community': { docs: ['lexicons', 'lexicon-validation', 'nsid', 'records'], events: /\blexicons?\b/i },
	'community-lexicon-calendar': { docs: ['lexicons'], events: /\bcalendar\b/i },
	atgeo: { events: /\bgeo\b|\bmaps?\b/i },
	'books-wg': { events: /\bbooks?\b/i }
};

/** Threads that read as the group's updates: recaps, notes and the like. */
const UPDATE = /\bupdates?\b|\brecap\b|\bnotes\b|\bminutes\b|\bsummary\b|\breport\b|\bmeeting\b/i;

export async function groupBoard(slug: string, topics: TopicRow[]) {
	const b = BOARD[slug] ?? {};
	const [docs, events] = await Promise.all([
		b.docs && wikiConfigured()
			? getWiki().then((w) => b.docs!.flatMap((s) => w.pages.find((p) => p.slug === s) ?? []).map((p) => ({ slug: p.slug, title: p.title, updatedAt: p.updatedAt, edits: p.edits })), () => [])
			: [],
		b.events && eventsConfigured()
			? getEvents().then((e) => e.events.filter((ev) => b.events!.test(ev.name)).map((ev) => ({ url: ev.url, name: ev.name, startsAt: ev.startsAt, location: ev.location })), () => [])
			: []
	]);
	return { docs, events, updates: topics.filter((t) => UPDATE.test(t.title)).slice(0, 3) };
}
