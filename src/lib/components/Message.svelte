<script lang="ts">
	import type { MessageView } from '#lib/colibri/types.ts';
	import { isMessage } from '#lib/colibri/types.ts';
	import { age, fullDate } from '#lib/time.ts';
	import { displayName } from '#lib/names.ts';
	import Avatar from './Avatar.svelte';
	import Icon from './Icon.svelte';
	import { deserialize } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { REACTIONS } from '#lib/limits.ts';
	import { searchEmoji } from '#lib/emoji.ts';
	import { tick } from 'svelte';

	let { message, href, compact = false, target = false, onreply, canReact = false }: {
		message: MessageView; href: string; compact?: boolean; target?: boolean; onreply?: () => void;
		/** Signed in and allowed to post here: reactions can be added and taken back. */
		canReact?: boolean;
	} = $props();

	// Reactions change on screen at once; the page's next load brings the real counts.
	let pending = $state<Record<string, boolean>>({});
	let picking = $state(false);
	// The picker's search: type a name (:thumbs or thumbs) for suggestions; arrows pick, Enter reacts.
	let query = $state('');
	let found = $state<{ emoji: string; name: string }[]>([]);
	let sel = $state(0);
	let searchBox: HTMLInputElement | undefined = $state();
	$effect(() => {
		const q = query;
		if (!q.replace(/:/g, '').trim()) { found = []; return; }
		let stale = false;
		searchEmoji(q).then((r) => { if (!stale) { found = r; sel = 0; } });
		return () => { stale = true; };
	});
	async function openPicker() {
		picking = !picking;
		query = '';
		if (picking) { await tick(); searchBox?.focus(); }
	}
	function searchKey(e: KeyboardEvent) {
		if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			if (found.length) sel = (sel + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % found.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			const pick = found[sel];
			if (pick) react(pick.emoji, !shown.find((r) => r.emoji === pick.emoji)?.viewerReacted);
		} else if (e.key === 'Escape') { picking = false; }
	}
	let failed = $state('');
	const shown = $derived.by(() => {
		const list = (message.reactions ?? []).map((r) => ({ ...r }));
		for (const [emoji, on] of Object.entries(pending)) {
			const r = list.find((x) => x.emoji === emoji);
			if (r && !!r.viewerReacted !== on) { r.count += on ? 1 : -1; r.viewerReacted = on; }
			else if (!r && on) list.push({ emoji, count: 1, viewerReacted: true });
		}
		return list.filter((r) => r.count > 0);
	});
	$effect(() => {
		// Once the server's counts agree with what was clicked, the local change is no longer needed.
		const real = message.reactions ?? [];
		for (const [emoji, on] of Object.entries(pending))
			if (!!real.find((r) => r.emoji === emoji)?.viewerReacted === on) delete pending[emoji];
	});
	async function react(emoji: string, on: boolean) {
		picking = false;
		failed = '';
		pending[emoji] = on;
		const body = new FormData();
		for (const [k, v] of Object.entries({ uri: message.uri, did: message.author.did, rkey: message.rkey, emoji, on: String(on) })) body.set(k, v);
		const res = await fetch('?/react', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } }).catch(() => null);
		const result = res ? deserialize(await res.text()) : null;
		if (result?.type !== 'success') {
			delete pending[emoji];
			failed = result?.type === 'failure' && typeof result.data?.error === 'string' ? result.data.error : "That reaction didn't go through.";
			return;
		}
		await invalidateAll();
	}

	const author = $derived(message.author);
	const hidden = $derived(message.labels?.some((l) => l.val === 'hidden'));
	// Links in plain text become anchors; everything else stays text.
	const parts = $derived(message.text.split(/(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g));
	const parent = $derived(isMessage(message.parent) ? message.parent : undefined);
	// A post's actions sit at its bottom right, on the reactions' line: icons on hover; a click on the post
	// spells them out, until a click elsewhere or Escape.
	let acts = $state(false);
	let el: HTMLElement | undefined = $state();
	function toggle(e: MouseEvent) {
		if ((!onreply && !canReact) || (e.target as Element).closest('a, button, input, textarea, img')) return;
		if (getSelection()?.toString()) return;
		acts = !acts;
	}
</script>

<svelte:window onclick={(e) => { if (!el?.contains(e.target as Node)) { acts = false; picking = false; } }}
	onkeydown={(e) => { if (e.key === 'Escape') { acts = false; picking = false; } }} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<article class="post" class:compact class:target class:acts id={message.rkey} bind:this={el} onclick={toggle}>
	{#if compact}<span class="gutter"></span>{:else}<a href="/u/{author.handle}" tabindex="-1" aria-label={displayName(author)}><Avatar {author} size={40} /></a>{/if}
	<div class="main">
		{#if !compact}
			<header>
				<a class="name" href="/u/{author.handle}">{displayName(author)}</a>
				<span class="handle">@{author.handle}</span>
				{#if parent}<a class="reply-to" href="#{parent.rkey}" title="In reply to {displayName(parent.author)}"><Icon name="replyArrow" size={13} />{displayName(parent.author)}</a>{/if}
				<a class="when" {href} title={fullDate(message.createdAt)}>{age(message.createdAt)}</a>
			</header>
		{/if}
		{#if parent}
			<a class="quote" href="#{parent.rkey}"><span class="qtext">{parent.text}</span></a>
		{/if}
		{#if hidden}
			<p class="gone">Hidden by the community's moderators.</p>
		{:else}
			<div class="body prose"><p>{#each parts as part, i}{#if i % 2}<a href={part} rel="nofollow ugc noopener">{part}</a>{:else}{part}{/if}{/each}</p></div>
			{#each message.attachments as a (a.url)}
				{#if a.mimeType.startsWith('image/')}
					<img class="att" src={a.previewUrl ?? a.url} alt={a.alt ?? ''} loading="lazy" width={a.width} height={a.height} />
				{:else}
					<a class="file" href={a.url}>{a.name ?? 'Attachment'}</a>
				{/if}
			{/each}
		{/if}
		{#if shown.length}
			<div class="reactions">
				{#each shown as r (r.emoji)}
					{#if canReact}
						<button class="reaction" class:mine={r.viewerReacted} aria-pressed={!!r.viewerReacted}
							title={r.viewerReacted ? 'Take back your reaction' : `React with ${r.emoji}`} onclick={() => react(r.emoji, !r.viewerReacted)}>{r.emoji} {r.count}</button>
					{:else}
						<span class="reaction" class:mine={r.viewerReacted}>{r.emoji} {r.count}</span>
					{/if}
				{/each}
			</div>
		{/if}
		{#if failed}<p class="failed">{failed}</p>{/if}
	</div>
	{#if onreply || canReact}
		<div class="actions">
			{#if canReact}
				<span class="react-wrap">
					<button onclick={openPicker} aria-label="React" aria-expanded={picking} title="React"><Icon name="smile" size={13} /><span class="al">React</span></button>
					{#if picking}
						<span class="picker">
							<input bind:this={searchBox} bind:value={query} onkeydown={searchKey} placeholder=":thumbs_up" aria-label="Find an emoji by name"
								role="combobox" aria-expanded={found.length > 0} aria-controls="emoji-{message.rkey}" autocomplete="off" spellcheck="false" />
							{#if query.replace(/:/g, '').trim()}
								<span class="found" id="emoji-{message.rkey}" role="listbox">
									{#each found as f, i (f.emoji)}
										<button role="option" aria-selected={i === sel} class:sel={i === sel} onmouseenter={() => (sel = i)}
											onclick={() => react(f.emoji, !shown.find((r) => r.emoji === f.emoji)?.viewerReacted)}><span class="fe">{f.emoji}</span><span class="fn">:{f.name}:</span></button>
									{:else}
										<span class="none">No emoji by that name</span>
									{/each}
								</span>
							{:else}
								<span class="quick" role="menu">
									{#each REACTIONS as e (e)}<button role="menuitem" onclick={() => react(e, !shown.find((r) => r.emoji === e)?.viewerReacted)} aria-label="React with {e}">{e}</button>{/each}
								</span>
							{/if}
						</span>
					{/if}
				</span>
			{/if}
			{#if onreply}<button onclick={onreply} aria-label="Reply" title="Reply"><Icon name="replyArrow" size={13} /><span class="al">Reply</span></button>{/if}
		</div>
	{/if}
</article>

<style>
	.post { position: relative; display: flex; gap: 10px; padding: 10px 0; border-radius: 6px; scroll-margin-top: 72px; }
	.post.compact { padding-top: 0; }
	.post.target { background: linear-gradient(90deg, var(--accent-soft), transparent 70%); }
	.gutter { width: 40px; flex: none; }
	.main { min-width: 0; flex: 1; }
	header { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; margin-bottom: 1px; }
	/* The name sits at the avatar's top-left: a tight line, so its letters start level with the avatar's top. */
	.name { font-weight: 600; color: var(--text); font-size: 14px; line-height: 1.15; }
	.name:hover { text-decoration: underline; }
	.handle { color: var(--muted); font-size: 13px; }
	.reply-to { display: inline-flex; gap: 4px; align-items: center; color: var(--muted); font-size: 13px; }
	.when { margin-left: auto; color: var(--muted); font-size: 13px; font-variant-numeric: tabular-nums; }
	/* The time reaches out to the right edge of the top bar's buttons (the bar's 20px padding). A phone has no room for that. */
	@media (min-width: 821px) { .when { margin-right: -20px; } }
	.when:hover, .reply-to:hover { color: var(--text); text-decoration: underline; }
	.quote { display: block; margin: 2px 0 6px; padding: 6px 12px; border-left: 3px solid var(--border); background: var(--surface-2);
		border-radius: 0 6px 6px 0; color: var(--text-2); font-size: 14px; }
	.qtext { display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
	.body p { white-space: pre-wrap; }
	.gone { color: var(--muted); font-style: italic; margin: 2px 0; }
	.att { display: block; margin-top: 8px; max-width: min(100%, 480px); max-height: 380px; height: auto; width: auto; border-radius: 8px; }
	.file { display: inline-block; margin-top: 6px; color: var(--accent); text-decoration: underline; }
	.reactions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
	.reaction { font-size: 13px; padding: 1px 9px; border-radius: 999px; background: var(--surface-2); color: var(--text-2); font-variant-numeric: tabular-nums; }
	.reaction.mine { background: var(--accent-soft); color: var(--accent-text); }
	button.reaction { border: 1px solid transparent; font: inherit; font-size: 13px; cursor: pointer; }
	button.reaction:hover { border-color: var(--border); }
	button.reaction.mine:hover { border-color: color-mix(in srgb, var(--accent) 40%, transparent); }
	.failed { margin: 4px 0 0; font-size: 13px; color: var(--danger); }
	.react-wrap { position: relative; display: inline-flex; }
	.picker { position: absolute; bottom: calc(100% + 8px); right: -4px; z-index: 6; display: flex; flex-direction: column; gap: 4px; width: 300px; padding: 6px;
		border-radius: 10px; background: var(--surface); border: 1px solid var(--border); box-shadow: 0 4px 14px var(--shadow); }
	.picker input { width: 100%; height: 30px; padding: 0 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--bg); color: var(--text); font: inherit; font-size: 13px; }
	.picker input:focus { outline: none; border-color: var(--accent); }
	.quick { display: flex; justify-content: space-between; }
	.actions .quick button { font-size: 18px; padding: 3px 5px; line-height: 1; }
	.found { display: flex; flex-direction: column; }
	.actions .found button { justify-content: flex-start; gap: 8px; padding: 4px 6px; color: var(--text-2); }
	.actions .found button.sel { background: var(--surface-2); color: var(--text); }
	.fe { font-size: 17px; line-height: 1; }
	.fn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 13px; }
	.none { padding: 4px 6px; font-size: 13px; color: var(--muted); }
	.post:has(.picker) .actions { opacity: 1; pointer-events: auto; }
	.actions { position: absolute; bottom: 6px; right: 0; display: flex; gap: 2px; padding: 3px; border-radius: 8px;
		background: var(--surface); border: 1px solid var(--border); box-shadow: 0 2px 8px var(--shadow); opacity: 0; pointer-events: none; }
	.post:hover .actions, .post:focus-within .actions, .post.acts .actions { opacity: 1; pointer-events: auto; }
	.al { display: none; }
	.post.acts .al { display: inline; }
	@media (hover: none) { .actions { position: static; opacity: 1; pointer-events: auto; border: 0; box-shadow: none; align-self: flex-start; } }
	.actions button { display: inline-flex; gap: 5px; align-items: center; background: none; border: 0; color: var(--muted); font: inherit; font-size: 13px;
		padding: 3px 7px; border-radius: 6px; cursor: pointer; }
	.actions button:hover { background: var(--surface-2); color: var(--text); }
</style>
