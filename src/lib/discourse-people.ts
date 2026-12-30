// People in the Discourse snapshot are usernames: an atproto handle for most (they signed in with
// atproto), else a name with underscores. Shaped like a profile, so Avatar and displayName take them.
export const snapshotPerson = (u: string) => ({
	did: `discourse:${u}`,
	handle: u,
	displayName: u.includes('.') ? undefined : u.replace(/_/g, ' ')
});
/** A Bluesky profile link for those who are atproto handles. */
export const snapshotProfile = (u: string) => (u.includes('.') ? `https://bsky.app/profile/${u}` : undefined);
