// Posts on their way: shown at the end of a thread or chat as soon as they're sent, until the page's own
// load has them. Writing goes through the member's PDS to Colibri, which takes a moment to index the post.
import type { MessageView, ProfileView } from '#lib/colibri/types.ts';
import { isMessage, type DeletedMessageView } from '#lib/colibri/types.ts';

export function sendingPosts(messages: () => (MessageView | DeletedMessageView)[], viewer: () => ProfileView | null | undefined) {
	let list = $state<{ id: number; text: string; at: string }[]>([]);
	let next = 0;
	const arrived = (text: string) => messages().some((m) => isMessage(m) && m.author.did === viewer()?.did && m.text.trim() === text);
	return {
		add(text: string) { list.push({ id: next++, text, at: new Date().toISOString() }); },
		/** The newest one didn't go through. */
		drop() { list.pop(); },
		/** The ones the page doesn't have yet, as messages to show. */
		get shown(): MessageView[] {
			const me = viewer();
			if (!me) return [];
			return list.filter((p) => !arrived(p.text)).map((p) => ({
				uri: '', rkey: `sending-${p.id}`, channel: '', author: me, text: p.text, createdAt: p.at, attachments: [], reactions: [], labels: []
			}));
		}
	};
}
