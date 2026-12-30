// Emoji by name, for the reaction picker's :shortcode search. Names are the Unicode ones as slugs
// (thumbs_up, party_popper), as colibri.social uses, plus the short aliases people type from Slack and
// GitHub (+1, tada, joy). The data (about 380 kB) loads only when someone starts typing.

const ALIASES: Record<string, string> = {
	'+1': 'thumbs_up', '-1': 'thumbs_down', thumbsup: 'thumbs_up', thumbsdown: 'thumbs_down', tada: 'party_popper',
	joy: 'face_with_tears_of_joy', rofl: 'rolling_on_the_floor_laughing', sob: 'loudly_crying_face', heart: 'red_heart',
	'100': 'hundred_points', smile: 'grinning_face_with_smiling_eyes', grin: 'beaming_face_with_smiling_eyes', wink: 'winking_face',
	heart_eyes: 'smiling_face_with_heart_eyes', sunglasses: 'smiling_face_with_sunglasses', thinking: 'thinking_face',
	pray: 'folded_hands', clap: 'clapping_hands', wave: 'waving_hand', muscle: 'flexed_biceps', eyes: 'eyes', fire: 'fire',
	cry: 'crying_face', laughing: 'grinning_squinting_face', confused: 'confused_face', smirk: 'smirking_face',
	raised_hands: 'raising_hands', check: 'check_mark_button', white_check_mark: 'check_mark_button', x: 'cross_mark',
	boom: 'collision', shrug: 'person_shrugging', facepalm: 'person_facepalming', rocket: 'rocket', sparkles: 'sparkles',
	upside_down: 'upside_down_face', slight_smile: 'slightly_smiling_face', ok_hand: 'ok_hand', star: 'star', bug: 'bug'
};
// Ties go to the most used reactions first.
const COMMON = ['👍', '❤️', '😂', '🎉', '🤔', '👀', '🙏', '🔥', '😍', '😢', '👏', '✅', '🚀', '💯', '😄', '🙌', '✨', '😅', '👎', '😮'];

interface Entry { emoji: string; slug: string; names: string[]; rank: number }
let entries: Promise<Entry[]> | undefined;

function load() {
	entries ??= import('unicode-emoji-json/data-by-emoji.json').then(({ default: data }) => {
		const bySlug = new Map<string, string[]>();
		for (const [alias, slug] of Object.entries(ALIASES)) bySlug.set(slug, [...(bySlug.get(slug) ?? []), alias]);
		return Object.entries(data as Record<string, { slug: string }>).map(([emoji, { slug }], i) => {
			const common = COMMON.indexOf(emoji);
			return { emoji, slug, names: [slug, ...(bySlug.get(slug) ?? [])], rank: common >= 0 ? common - 100 : i };
		});
	});
	return entries;
}

/** The emoji with exactly this name or alias, if any. Discourse also writes slightly different names
 *  (thumbsup, slight_smile, white_check_mark), which the aliases cover for the common ones. */
export async function emojiByName(name: string): Promise<string | undefined> {
	const n = name.toLowerCase();
	return (await load()).find((e) => e.names.includes(n))?.emoji;
}

/** Up to `max` emoji for what was typed, with or without the colons: whole names, then names that start
 *  with it, then a word in the name that does, then names that contain it. */
export async function searchEmoji(typed: string, max = 8): Promise<{ emoji: string; name: string }[]> {
	const q = typed.trim().toLowerCase().replace(/^:|:$/g, '').replace(/\s+/g, '_');
	if (!q) return [];
	const scored: { e: Entry; name: string; score: number }[] = [];
	for (const e of await load()) {
		let best: { name: string; score: number } | undefined;
		for (const n of e.names) {
			const score = n === q ? 0 : n.startsWith(q) ? 1 : n.includes(`_${q}`) ? 2 : n.includes(q) ? 3 : -1;
			if (score >= 0 && (!best || score < best.score)) best = { name: n, score };
		}
		if (best) scored.push({ e, ...best });
	}
	scored.sort((a, b) => a.score - b.score || a.e.rank - b.e.rank);
	return scored.slice(0, max).map(({ e, name }) => ({ emoji: e.emoji, name }));
}
