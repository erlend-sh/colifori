// People on the Discourse forum, shaped like profiles so Avatar and displayName take them. Most signed
// in with atproto, so their username is their handle.
import type { Person } from '#lib/server/working-groups.ts';

export const asProfile = (p: Person) => ({ did: `discourse:${p.username}`, handle: p.username, displayName: p.name && p.name !== p.username ? p.name : undefined, avatar: p.avatar });
/** Their page: their Bluesky profile when their username is a handle, else their forum profile. */
export const profileHref = (p: Person, forum: string) => (p.username.includes('.') ? `https://bsky.app/profile/${p.username}` : `${forum}/u/${p.username}`);

/** A thread from the Atmosphere forum, listed in the Index beside Colibri's. */
export interface ForumRow {
	id: number; title: string; href: string; lastAt: string; posts: number; closed: boolean; people: Person[];
	/** Its working group, or else its category on the forum (`external`). */
	category: { name: string; href: string; external: boolean };
}
