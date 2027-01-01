import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value || undefined;

export const variables = defineEnvVars({
	/** The Colibri community this forum shows. */
	COLIBRI_COMMUNITY: { schema: (v) => v || 'did:plc:b547othf6o3olfn2gbz4vjgd' },
	/** The community's icon, in place of the one set on Colibri: a URL, or a path under static/. "off" keeps
	 *  Colibri's. Defaults to the Atmosphere goose for the Atmosphere Dev space. */
	COMMUNITY_ICON: { schema: optional },
	/** The community's managing AppView. */
	COLIBRI_APPVIEW: { schema: (v) => v || 'did:web:api.colibri.social' },
	/** The Atmosphere Group (org.atgrp) this forum is paired with, by DID. Optional and additive: its public
	 *  spaces, such as articles, appear beside the forum. Off unless set (mu socials pairs with did:plc:f7wkcbuhvjld7tb4w2zbdr2y). */
	ATGRP_GROUP: { schema: (v) => (v === 'off' ? undefined : v || undefined) },
	/** A lichen.wiki wiki shown as the Wiki page: the at:// URI of its wiki.lichen.wiki record. "off" hides it.
	 *  Defaults to the atproto wiki (lichen.wiki/@atproto.wiki/atprotowiki). */
	LICHEN_WIKI: { schema: (v) => (v === 'off' ? undefined : v || 'at://did:plc:qpadnazsvauteint4uthqxuc/wiki.lichen.wiki/atprotowiki') },
	/** The Links page: the at:// URI of a Semble collection (network.cosmik.collection). Off unless set. */
	SEMBLE_COLLECTION: { schema: (v) => (v === 'off' ? undefined : v || undefined) },
	/** The Events page: an atmosphere.community-style events page whose event cards are read. "off" hides it. */
	EVENTS_SOURCE: { schema: (v) => (v === 'off' ? undefined : v || 'https://atmosphere.community/events') },
	/** The Working groups page, a prototype until Atmosphere Groups are widely used: the working groups of a
	 *  Discourse forum, read through its public API. "off" hides it. Defaults to the Atmosphere forum. */
	WORKING_GROUPS: { schema: (v) => (v === 'off' ? undefined : v || 'https://discourse.atmosphere.community') },
	/** The reader account: a community member whose view is shown to everyone. */
	READER_IDENTIFIER: { schema: optional },
	READER_APP_PASSWORD: { schema: optional },
	// Skips DID resolution when set (handy for a PDS you already know).
	READER_PDS: { schema: optional },
	/** The text channels guests may read, by key (the part after /c/ in a channel's URL), comma-separated. A
	 *  second lock on top of the reader account's role: a channel shows to guests only if it is listed here and
	 *  the reader can see it. "*" allows every channel the reader can see; "off" hides everything from guests.
	 *  Defaults to Atmosphere Dev's 25 text channels, all of them public. */
	PUBLIC_CHANNELS: { schema: (v) => v || '3n526t5phnd2p,3n4zz2ta3hc2p,3n4zxxssouc2p,3n4zzkx5hb32p,3n527ri6al52p,3n5bksdztoe2h,3n4zyyujijc2p,3n526ttwqf32p,3n54ikobmye2p,3n4zt4jcw462p,3n5gercrdtj2b,3n527r7vvln2p,3n526tlu22t2p,3n52qecxbpb2p,3n526u4extt2p,3n4zt6q5mbx2p,3n4ztacu2ax2p,3n526rojwxd2p,3n526sedded2p,3n526vq7h532p,3n526sqelid2p,3n526rhk5t32p,3n526velis32p,3n526uo7pjd2p,3n54fbbfrmr2p' },
	/** The sidebar's My channels for everyone who hasn't picked their own (picking isn't built yet): channel keys,
	 *  comma-separated, at most five; the sidebar shows the rest behind "show all". Defaults to Atmosphere Dev's general,
	 *  announcements, showcase, protocol and frontend. */
	MY_CHANNELS: { schema: (v) => v || '3n4zt4jcw462p,3n527ri6al52p,3n52qecxbpb2p,3n526rhk5t32p,3n54ikobmye2p' },
	/** How long a public read is reused, in milliseconds. */
	READ_CACHE_MS: { schema: (v) => Number(v || 2000) },

	/** The forum's public https URL. Empty in development: OAuth then uses atproto's loopback client. */
	PUBLIC_URL: { schema: optional },
	/** Signs session cookies. Required when PUBLIC_URL is set: openssl rand -hex 32 */
	SESSION_SECRET: { schema: optional },
	/** The OAuth client's private key, a JSON-encoded JWK: pnpm exec atproto-oauth setup */
	OAUTH_PRIVATE_KEY: { schema: optional },
	/** Where signed-in sessions are kept. A persistent volume in production. */
	DATA_DIR: { schema: (v) => v || 'data' }
});
