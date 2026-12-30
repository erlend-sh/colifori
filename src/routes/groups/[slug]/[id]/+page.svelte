<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import { displayName } from '#lib/names.ts';
	import { snapshotPerson, snapshotProfile } from '#lib/discourse-people.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.thread);
	const shownAll = $derived(t.posts.length >= t.total);
</script>

<svelte:head><title>{t.title} · {data.group.name}</title></svelte:head>

<TopBar title={t.title} under={{ icon: 'groups', label: data.group.name, href: `/groups/${data.group.slug}` }} />

<div class="board">
	<p class="note">From the old Discourse forum, read only.{#if !shownAll}{' '}The snapshot kept {t.posts.length} of its {t.total} posts.{/if}</p>
	<ol class="posts">
		{#each t.posts as p, i (i)}
			{@const who = snapshotPerson(p.author)}
			{@const href = snapshotProfile(p.author)}
			<li class="post" id="p{i + 1}">
				<Avatar author={who} size={36} />
				<div class="main">
					<header>
						{#if href}<a class="name" {href} target="_blank" rel="noopener">{displayName(who)}</a>{:else}<span class="name">{displayName(who)}</span>{/if}
						{#if p.replyTo}<a class="re" href="#p{p.replyTo}">↩ #{p.replyTo}</a>{/if}
						<time datetime={p.at} title={fullDate(p.at)}>{age(p.at)}</time>
					</header>
					{#if p.html}
						<!-- Rendered on the server from the post's markdown, with raw HTML escaped and links checked. -->
						<div class="text md">{@html p.html}</div>
					{:else}
						{#if p.quote}<p class="text">{p.quote}</p>{/if}
						{#if p.summary}<p class="summary" title="A summary of the post: the snapshot didn't keep its full text">{p.summary}</p>{/if}
					{/if}
					{#if p.likes}<p class="likes">♥ {p.likes}</p>{/if}
				</div>
			</li>
		{/each}
	</ol>
</div>
<Side>
	<div class="ctx">
		<section><h2>Prototype</h2><p>Working groups will be Atmosphere Groups. This thread is from a snapshot of the old Discourse forum, so it can't be replied to here.</p></section>
	</div>
</Side>

<style>
	.note { margin-top: 14px; margin-bottom: 0; padding: 0 calc(var(--head-x) + 15px) 0 15px; font-size: 13px; color: var(--muted); }
	.posts { list-style: none; margin-top: 0; margin-bottom: 0; padding: 6px calc(var(--head-x) + 15px) 40px 15px; }
	.post { display: flex; gap: 10px; padding: 12px 0; scroll-margin-top: 72px; }
	.post + .post { border-top: 1px solid var(--border); }
	.main { min-width: 0; flex: 1; }
	header { display: flex; align-items: baseline; gap: 8px; margin-bottom: 2px; }
	.name { font-weight: 600; font-size: 14px; color: var(--text); }
	a.name:hover { text-decoration: underline; }
	.re { font-size: 13px; color: var(--muted); }
	time { margin-left: auto; font-size: 13px; color: var(--muted); }
	.text { margin: 0; line-height: 1.55; overflow-wrap: anywhere; }
	p.text { white-space: pre-wrap; }
	.md :global(:is(p, ul, ol, blockquote, pre)) { margin: 0 0 .7em; }
	.md :global(:is(h1, h2, h3, h4)) { font-size: 1.05em; font-weight: 600; margin: 1em 0 .4em; }
	.md :global(:is(ul, ol)) { padding-left: 1.3em; list-style: disc; }
	.md :global(ol) { list-style: decimal; }
	.md :global(a) { color: var(--accent-text); text-decoration: underline; text-underline-offset: 2px; }
	.md :global(blockquote) { border-left: 3px solid var(--border); padding-left: 10px; color: var(--text-2); }
	.md :global(code) { font-family: ui-monospace, monospace; font-size: .9em; background: var(--surface-2); padding: 1px 4px; border-radius: 4px; }
	.md :global(pre) { overflow-x: auto; padding: 8px 10px; background: var(--surface-2); border-radius: 6px; }
	.md :global(img) { max-width: 100%; height: auto; }
	.md :global(> :last-child) { margin-bottom: 0; }
	.summary { margin: 4px 0 0; color: var(--text-2); font-style: italic; line-height: 1.5; }
	.likes { margin: 4px 0 0; font-size: 12.5px; color: var(--muted); }
</style>
