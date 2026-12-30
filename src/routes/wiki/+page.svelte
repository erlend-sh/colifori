<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import { channelHref } from '#lib/colibri/space.ts';
	import { TOPICS_CATEGORY, UNLISTED, WIKI_TOPICS } from '#lib/wiki-topics.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// The community's Topics, each a card of the pages tagged with it (placed by hand for now: see
	// src/lib/wiki-topics.ts). Without a Topics category, the index is a plain list of pages.
	const topicChannels = $derived(data.configured ? (data.sections?.find((s) => s.name === TOPICS_CATEGORY)?.channels ?? []) : []);
	const bySlug = $derived(new Map(data.wiki.pages.map((p) => [p.slug, p])));
	const topics = $derived(topicChannels.map((c) => ({ channel: c, pages: (WIKI_TOPICS[c.name] ?? []).flatMap((s) => bySlug.get(s) ?? []) })));
	const untagged = $derived.by(() => {
		const tagged = new Set(topics.flatMap((t) => t.pages.map((p) => p.slug)));
		return data.wiki.pages.filter((p) => !tagged.has(p.slug) && !UNLISTED.has(p.slug));
	});
	const recent = $derived(data.wiki.pages.filter((p) => p.updatedAt && !p.slug.startsWith('_')).toSorted((a, b) => Date.parse(b.updatedAt!) - Date.parse(a.updatedAt!)).slice(0, 4));
</script>

<svelte:head><title>Wiki · {data.community?.name}</title></svelte:head>

<TopBar icon="book" title="wiki" description={data.wiki.description}>
	{#snippet actions()}
		<a class="btn ghost small" href={data.wiki.url} target="_blank" rel="noopener">Open on lichen.wiki</a>
	{/snippet}
</TopBar>

{#snippet row(p: (typeof data.wiki.pages)[number])}
	<li><a class="wk-page" href="/wiki/{encodeURIComponent(p.slug)}"><span class="grow">{p.title}</span>{#if p.updatedAt}<time class="wk-age" datetime={p.updatedAt} title="Edited {fullDate(p.updatedAt)}">{age(p.updatedAt)}</time>{/if}</a></li>
{/snippet}

<div class="board">
	{#if topics.length}
		<div class="head">
			<div class="tabs" role="tablist" aria-label="Wiki"><span role="tab" aria-selected="true" class="on">topics</span></div>
			<p class="desc">The Topics of {data.community?.name}, each a tag on the wiki.{#if bySlug.has('home')}{' '}Start at <a href="/wiki/home">Home</a>.{/if}</p>
		</div>
		<div class="topics">
			{#each topics as t (t.channel.space)}
				<section class="topic" class:blank={!t.pages.length}>
					<h2><a href={channelHref(t.channel)}><span class="hash">#</span>{t.channel.name}</a>{#if t.pages.length}<span class="n">{t.pages.length}</span>{/if}</h2>
					{#if t.pages.length}<ul>{#each t.pages as p (p.slug)}{@render row(p)}{/each}</ul>{:else}<p class="none">No pages yet</p>{/if}
				</section>
			{/each}
			{#if untagged.length}
				<section class="topic">
					<h2>Not in a topic yet<span class="n">{untagged.length}</span></h2>
					<ul>{#each untagged as p (p.slug)}{@render row(p)}{/each}</ul>
				</section>
			{/if}
		</div>
	{:else if data.wiki.pages.length}
		<ul class="pages">
			{#each data.wiki.pages as p (p.slug)}
				<li>
					<a class="row" href="/wiki/{encodeURIComponent(p.slug)}">
						<span class="text">
							<b>{p.title}</b>
							{#if p.excerpt}<span class="ex">{p.excerpt}</span>{/if}
						</span>
						{#if p.updatedAt}<time class="age" datetime={p.updatedAt} title="Edited {fullDate(p.updatedAt)}">{age(p.updatedAt)}</time>{/if}
					</a>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="empty">This wiki has no pages yet.</p>
	{/if}
</div>
<Side>
	<div class="ctx">
		{#if recent.length}
			<section><h2>Recently edited</h2><ul>{#each recent as p (p.slug)}<li><a class="grow" href="/wiki/{p.slug}">{p.title}</a><time class="n" datetime={p.updatedAt} title={fullDate(p.updatedAt!)}>{age(p.updatedAt!)}</time></li>{/each}</ul></section>
		{/if}
		<section><h2>Wiki</h2><p><a href={data.wiki.url} target="_blank" rel="noopener">{data.wiki.name} on lichen.wiki</a></p></section>
	</div>
</Side>

<style>
	.pages { list-style: none; margin: 0; padding: 0; }
	.pages li + li { border-top: 1px solid var(--border); }
	.row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center; padding: 12px 15px 12px 42px; color: inherit; text-decoration: none; }
	.row:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	.text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
	b { font-weight: 600; font-size: 15px; }
	.row:hover b { color: var(--accent); }
	.ex { color: var(--muted); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.age { color: var(--muted); font-size: 13px; justify-self: end; }
	.empty { color: var(--muted); padding: 18px 15px; }

	.head { padding: 18px 15px 6px; }
	.tabs { display: flex; align-items: center; gap: 22px; }
	.tabs span { font-size: 19px; font-weight: 600; line-height: 1.3; color: var(--muted); }
	.tabs .on { color: var(--text); text-decoration: underline 2px var(--accent); text-underline-offset: 7px; }
	.desc { margin: 10px 0 0; font-size: 13px; color: var(--muted); max-width: 70ch; }
	.desc a { color: inherit; text-decoration: underline; text-underline-offset: 2px; }
	/* Cards packed in columns, so a short card never leaves a gap beside a tall one. */
	.topics { columns: 260px; column-gap: 14px; padding: 14px calc(var(--head-x) + 15px) 40px 15px; }
	.topic { break-inside: avoid; margin: 0 0 14px; border: 1px solid var(--border); border-radius: var(--radius); padding: 10px 6px 6px; }
	.topic.blank { border-style: dashed; }
	.topic h2 { display: flex; align-items: baseline; margin: 0 8px 4px; font-size: 15px; font-weight: 600; }
	.topic h2 a { color: inherit; text-decoration: none; }
	.topic h2 a:hover { color: var(--accent-text); }
	.hash { color: var(--muted); font-weight: 500; margin-right: 1px; }
	.n { margin-left: auto; font-size: 12px; font-weight: 500; color: var(--muted); }
	.topic ul { list-style: none; margin: 0; padding: 0; }
	.wk-page { display: flex; align-items: baseline; gap: 10px; padding: 4px 8px; border-radius: 6px; font-size: 14px; color: var(--text-2); text-decoration: none; }
	.wk-page:hover { background: var(--hover); color: var(--accent-text); }
	.grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.wk-age { font-size: 12px; color: var(--muted); }
	.none { margin: 0 8px 6px; font-size: 13px; color: var(--muted); }
</style>
