<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import { plural } from '#lib/context.ts';
	import { displayName } from '#lib/names.ts';
	import { asProfile, profileHref } from '#lib/forum-people.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const g = $derived(data.group);
	const forum = $derived(new URL(g.url).origin);
	const people = $derived(data.members?.people ?? data.posting);
</script>

<svelte:head><title>{g.name} · Working groups · {data.community?.name}</title></svelte:head>

<TopBar title={g.name} under={{ icon: 'groups', label: 'working groups', href: '/groups' }}>
	{#snippet actions()}
		<a class="btn ghost small" href={g.url} target="_blank" rel="noopener">Open on the forum</a>
		<button class="btn small" disabled title="Joining comes with Atmosphere Groups">Join</button>
	{/snippet}
</TopBar>

<div class="board">
	<div class="intro">
		<p>{g.blurb}</p>
		<p class="meta">{#if data.members}{plural(data.members.total, 'member')} · {/if}{plural(g.topicCount, 'thread')}</p>
	</div>
	{#if data.topics.length}
		<ol class="threads">
			{#each data.topics as t (t.id)}
				<li>
					<a class="row" href="/groups/{g.slug}/{t.id}">
						<span class="t">{#if t.pinned}<Icon name="pin" size={12} />{/if}{t.title}</span>
						<span class="faces">{#each t.people as p (p.username)}<span title={displayName(asProfile(p))}><Avatar author={asProfile(p)} size={20} /></span>{/each}</span>
						<span class="n">{plural(t.posts, 'post')}</span>
						<time datetime={t.lastAt} title={fullDate(t.lastAt)}>{age(t.lastAt)}</time>
					</a>
				</li>
			{/each}
		</ol>
		{#if g.topicCount > data.topics.length}<p class="more"><a href={g.url} target="_blank" rel="noopener">Older threads on the forum</a></p>{/if}
	{:else}
		<p class="empty">No threads yet.</p>
	{/if}
</div>
<Side>
	<div class="ctx">
		{#if people.length}
			<section><h2>{data.members ? 'Members' : "Who's posting"}</h2>
				<ul>{#each people.slice(0, 8) as p (p.username)}<li><Avatar author={asProfile(p)} size={18} /><a class="grow" href={profileHref(p, forum)} target="_blank" rel="noopener">{displayName(asProfile(p))}</a></li>{/each}</ul>
				{#if data.members && data.members.total > 8}<p>and {plural(data.members.total - 8, 'other')}</p>{/if}
			</section>
		{/if}
		<section><h2>Prototype</h2><p>Read from the <a href={forum} target="_blank" rel="noopener">Atmosphere forum</a> until working groups are Atmosphere Groups.</p></section>
	</div>
</Side>

<style>
	.intro { padding: 18px calc(var(--head-x) + 15px) 8px 15px; }
	.intro p { margin: 0 0 8px; max-width: 70ch; color: var(--text-2); line-height: 1.55; }
	.intro .meta { font-size: 13px; color: var(--muted); }
	.threads { list-style: none; margin-top: 0; margin-bottom: 0; padding: 0; }
	.threads li + li { border-top: 1px solid var(--border); }
	.row { display: grid; grid-template-columns: minmax(0, 1fr) auto 70px 60px; gap: 14px; align-items: center; padding: 11px calc(var(--head-x) + 15px) 11px 15px; color: inherit; text-decoration: none; }
	.row:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	.t { display: flex; align-items: center; gap: 6px; font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.t :global(svg) { flex: none; color: var(--muted); }
	.row:hover .t { color: var(--accent-text); }
	.faces { display: inline-flex; }
	.faces > span { display: inline-flex; margin-left: -5px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); }
	.faces > span:first-child { margin-left: 0; }
	.n, time { font-size: 13px; color: var(--muted); text-align: right; }
	.more { padding: 12px 15px; font-size: 13px; }
	.more a { color: var(--muted); text-decoration: underline; }
	.empty { color: var(--muted); padding: 18px 15px; }
	.ctx li { gap: 8px; }
	@media (max-width: 640px) { .row { grid-template-columns: minmax(0, 1fr) auto auto; } .faces { display: none; } }
</style>
