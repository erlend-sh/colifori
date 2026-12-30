<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import { displayName } from '#lib/names.ts';
	import { plural } from '#lib/context.ts';
	import { asProfile, profileHref } from '#lib/forum-people.ts';
	import type { getTopic } from '#lib/server/working-groups.ts';

	/** A Discourse topic, read only. `under` is the line under its title: its working group, or its forum category. */
	let { topic, under }: { topic: Awaited<ReturnType<typeof getTopic>>; under: { icon: 'groups' | 'discourse'; label: string; href: string } } = $props();
	const t = $derived(topic);
	const forum = $derived(new URL(t.url).origin);
</script>

<svelte:head><title>{t.title} · {under.label}</title></svelte:head>

<TopBar title={t.title} {under}>
	{#snippet actions()}
		<a class="btn ghost small" href={t.url} target="_blank" rel="noopener">Reply on the forum</a>
	{/snippet}
</TopBar>

<div class="board">
	<ol class="posts">
		{#each t.posts as p (p.id)}
			{@const who = asProfile(p.author)}
			<li class="post" id="p{p.number}">
				<a href={profileHref(p.author, forum)} target="_blank" rel="noopener" tabindex="-1" aria-hidden="true"><Avatar author={who} size={36} /></a>
				<div class="main">
					<header>
						<a class="name" href={profileHref(p.author, forum)} target="_blank" rel="noopener">{displayName(who)}</a>
						{#if p.replyTo}<a class="re" href="#p{p.replyTo}">↩ #{p.replyTo}</a>{/if}
						<time datetime={p.at} title={fullDate(p.at)}>{age(p.at)}</time>
					</header>
					<!-- Rendered on the server from the post's markdown, with raw HTML escaped and links checked. -->
					<div class="md">{@html p.html}</div>
					{#if p.likes}<p class="likes">♥ {p.likes}</p>{/if}
				</div>
			</li>
		{/each}
	</ol>
	{#if t.total > t.posts.length}<p class="more"><a href="{t.url}/{t.posts.length + 1}" target="_blank" rel="noopener">{plural(t.total - t.posts.length, 'more post')} on the forum</a></p>{/if}
</div>
<Side>
	<div class="ctx">
		{#if under.icon === 'groups'}
			<section><h2>Prototype</h2><p>Working groups will be Atmosphere Groups. Until then this thread is read from the <a href={t.url} target="_blank" rel="noopener">Atmosphere forum</a>, where you can reply.</p></section>
		{:else}
			<section><h2>From the forum</h2><p>This thread is read from the <a href={t.url} target="_blank" rel="noopener">Atmosphere forum</a>, where you can reply.</p></section>
		{/if}
	</div>
</Side>

<style>
	.posts { list-style: none; margin-top: 0; margin-bottom: 0; padding: 6px calc(var(--head-x) + 15px) 0 15px; }
	.post { display: flex; gap: 10px; padding: 12px 0; scroll-margin-top: 72px; }
	.post + .post { border-top: 1px solid var(--border); }
	.main { min-width: 0; flex: 1; }
	header { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
	.name { font-weight: 600; font-size: 14px; color: var(--text); }
	.name:hover { text-decoration: underline; }
	.re { font-size: 13px; color: var(--muted); }
	time { margin-left: auto; font-size: 13px; color: var(--muted); }
	.md { line-height: 1.55; overflow-wrap: anywhere; }
	.md :global(:is(p, ul, ol, blockquote, pre, table)) { margin: 0 0 .7em; }
	.md :global(:is(h1, h2, h3, h4)) { font-size: 1.05em; font-weight: 600; margin: 1em 0 .4em; }
	.md :global(:is(ul, ol)) { padding-left: 1.3em; list-style: disc; }
	.md :global(ol) { list-style: decimal; }
	.md :global(a) { color: var(--accent-text); text-decoration: underline; text-underline-offset: 2px; }
	.md :global(blockquote) { border-left: 3px solid var(--border); padding-left: 10px; color: var(--text-2); }
	.md :global(code) { font-family: ui-monospace, monospace; font-size: .9em; background: var(--surface-2); padding: 1px 4px; border-radius: 4px; }
	.md :global(pre) { overflow-x: auto; padding: 8px 10px; background: var(--surface-2); border-radius: 6px; }
	.md :global(pre code) { background: none; padding: 0; }
	.md :global(img) { max-width: 100%; height: auto; }
	.md :global(:is(th, td)) { border: 1px solid var(--border); padding: 3px 8px; }
	.md :global(> :last-child) { margin-bottom: 0; }
	.likes { margin: 4px 0 0; font-size: 12.5px; color: var(--muted); }
	.more { padding: 12px 15px 40px; font-size: 13px; }
	.more a { color: var(--muted); text-decoration: underline; }
</style>
