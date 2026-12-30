<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Avatar from '#lib/components/Avatar.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import { plural } from '#lib/context.ts';
	import { displayName } from '#lib/names.ts';
	import { snapshotPerson, snapshotProfile } from '#lib/discourse-people.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const g = $derived(data.group);
</script>

<svelte:head><title>{g.name} · Working groups · {data.community?.name}</title></svelte:head>

<TopBar title={g.name} under={{ icon: 'groups', label: 'working groups', href: '/groups' }}>
	{#snippet actions()}
		<button class="btn small" disabled title="Joining comes with Atmosphere Groups">Join</button>
	{/snippet}
</TopBar>

<div class="board">
	<div class="intro">
		<p>{g.blurb}</p>
		<p class="meta">{plural(g.members, 'member')} · {plural(data.threads.length, 'thread')}</p>
	</div>
	{#if data.threads.length}
		<ol class="threads">
			{#each data.threads as t (t.id)}
				<li>
					<a class="row" href="/groups/{g.slug}/{t.id}">
						<span class="t">{t.title}</span>
						<span class="faces">{#each t.people as u (u)}<span title={displayName(snapshotPerson(u))}><Avatar author={snapshotPerson(u)} size={20} /></span>{/each}</span>
						<span class="n">{plural(t.total, 'post')}</span>
						<time datetime={t.lastAt} title={fullDate(t.lastAt)}>{age(t.lastAt)}</time>
					</a>
				</li>
			{/each}
		</ol>
	{:else}
		<p class="empty">{g.madeUp ? "This group is made up for the prototype, so it has no threads." : 'No threads yet.'}</p>
	{/if}
</div>
<Side>
	<div class="ctx">
		{#if data.people.length}
			<section><h2>Who's posted</h2><ul>{#each data.people.slice(0, 8) as u (u)}{@const href = snapshotProfile(u)}<li><Avatar author={snapshotPerson(u)} size={18} />{#if href}<a class="grow" {href} target="_blank" rel="noopener">{displayName(snapshotPerson(u))}</a>{:else}<span class="grow">{displayName(snapshotPerson(u))}</span>{/if}</li>{/each}</ul></section>
		{/if}
		<section><h2>Prototype</h2><p>Threads from the old Discourse forum, as they stood in October 2026. Member counts are made up.</p></section>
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
	.t { font-size: 15px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.row:hover .t { color: var(--accent-text); }
	.faces { display: inline-flex; }
	.faces > span { display: inline-flex; margin-left: -5px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); }
	.faces > span:first-child { margin-left: 0; }
	.n, time { font-size: 13px; color: var(--muted); text-align: right; }
	.empty { color: var(--muted); padding: 18px 15px; }
	.ctx li { gap: 8px; }
	@media (max-width: 640px) { .row { grid-template-columns: minmax(0, 1fr) auto auto; } .faces { display: none; } }
</style>
