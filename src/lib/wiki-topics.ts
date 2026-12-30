// The wiki's index lists its pages under the Topics of the Colibri community (the channels of its
// Topics category), each meant to be a tag on the wiki's pages. Syncing those tags to lichen.wiki
// isn't built yet, so for now the pages are placed here by hand: topic channel name → page slugs.
// A page can sit under more than one topic. Pages under none show in "Not in a topic yet".
export const TOPICS_CATEGORY = 'Topics';

export const WIKI_TOPICS: Record<string, string[]> = {
	accessibility: [],
	'custom-feeds': ['feed-generators'],
	frontend: ['bluesky-clients', 'libraries', 'tools', 'wishlist-long-form-article-display-in-bluesky'],
	firehose: ['firehose', 'event-stream', 'jetstream', 'websocket'],
	labelers: ['labelers', 'labels', 'ozone'],
	lexicon: ['lexicons', 'lexicon-validation', 'nsid', 'records', 'collections', 'rkey', 'tid', 'sidecar-pattern', 'xprc'],
	moderation: ['ozone', 'labels', 'pds-banlist', 'publicpolicy'],
	oauth: ['oauth', 'app-passwords'],
	'pds-dev': ['pds-2', 'pds-implementations', 'pds-implementations-2', 'implementations', 'requirements', 'data-repositories', 'mst', 'car-files', 'blobs', 'dag-cbor', 'cid', 'working-group-mobile-pds'],
	'plc-directory': ['did', 'did-plc', 'did-web', 'handles', 'dual-identifiers', 'rotation-keys'],
	'pds-operators': ['pds', 'requirements', 'pds-banlist'],
	protocol: ['appview', 'at-uri', 'cross-protocol-interop', 'deep-dive', 'explainers', 'reference', 'verification', 'xprc'],
	'relay-operators': ['relay', 'jetstream'],
	security: ['signing-keys', 'rotation-keys', 'k256', 'p256', 'app-passwords', 'mls'],
	spaces: ['mls']
};

/** Pages left out of "Not in a topic yet": the start page and the wiki's own scaffolding. */
export const UNLISTED = new Set(['home', '_sidebar', 'import-warnings']);
