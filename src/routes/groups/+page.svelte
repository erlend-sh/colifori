<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { age, fullDate } from '#lib/time.ts';
	import { plural } from '#lib/context.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const members = $derived(data.groups.reduce((n, g) => n + g.members, 0));
</script>

<svelte:head><title>Working groups · {data.community?.name}</title></svelte:head>

<TopBar icon="groups" title="working groups" description="Working groups dig into one part of the protocol or ecosystem together. Join the ones you want to follow." />

<div class="board">
	<ul class="grid">
		{#each data.groups as g (g.slug)}
			<li class="card">
				<a class="name" href="/groups/{g.slug}">{g.name}</a>
				<p>{g.blurb}</p>
				<div class="foot">
					<span><Icon name="groups" size={13} />{plural(g.members, 'member')}</span>
					{#if g.threadCount}<span><Icon name="thread" size={13} />{plural(g.threadCount, 'thread')}</span>{/if}
					{#if g.lastAt}<time datetime={g.lastAt} title={fullDate(g.lastAt)}>{age(g.lastAt)}</time>{/if}
					<button class="btn small" disabled title="Joining comes with Atmosphere Groups">Join</button>
				</div>
			</li>
		{/each}
	</ul>
</div>
<Side>
	<div class="ctx">
		<section><h2>About</h2><p>{plural(data.groups.length, 'working group')} · {plural(members, 'member')}</p></section>
		<section><h2>Prototype</h2><p>These will be Atmosphere Groups. Until enough people are on those, the groups and their threads are a snapshot of the old Discourse forum, and the member counts are made up.</p></section>
	</div>
</Side>

<style>
	.grid { list-style: none; margin-top: 0; margin-bottom: 0; padding: 18px calc(var(--head-x) + 15px) 40px 15px; display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
	.card { display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid var(--border); border-radius: var(--radius); }
	.name { font-size: 15.5px; font-weight: 600; color: var(--text); text-decoration: none; }
	.name:hover { color: var(--accent-text); }
	.card p { margin: 0; flex: 1; font-size: 13.5px; line-height: 1.5; color: var(--text-2); }
	.foot { display: flex; align-items: center; gap: 14px; font-size: 12.5px; color: var(--muted); }
	.foot span { display: inline-flex; align-items: center; gap: 5px; }
	.foot .btn { margin-left: auto; }
</style>
