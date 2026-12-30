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
	const b = $derived(data.board);
	const lastAt = $derived(data.topics.map((t) => t.lastAt).sort().at(-1));

	// Schedule: this month, a dot on each day with one of the group's events, then the next two (or the last one).
	const now = new Date();
	const y = now.getUTCFullYear(), m = now.getUTCMonth();
	const monthName = now.toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
	const cells = [...Array(new Date(Date.UTC(y, m, 1)).getUTCDay()).fill(0), ...Array.from({ length: new Date(Date.UTC(y, m + 1, 0)).getUTCDate() }, (_, i) => i + 1)];
	const evDays = $derived(new Set(b.events.map((e) => new Date(e.startsAt)).filter((d) => d.getUTCFullYear() === y && d.getUTCMonth() === m).map((d) => d.getUTCDate())));
	const upcoming = $derived(b.events.filter((e) => Date.parse(e.startsAt) > Date.now()).slice(0, 2));
	const lastEvent = $derived(upcoming.length ? undefined : b.events.filter((e) => Date.parse(e.startsAt) <= Date.now()).at(-1));
	const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en', { timeZone: 'UTC', ...o });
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
		<p class="meta">
			<span><Icon name="groups" size={13} />{data.members ? plural(data.members.total, 'member') : `${plural(data.posting.length, 'person', 'people')} posting`}</span>
			<span><Icon name="thread" size={13} />{plural(g.topicCount, 'thread')}</span>
			{#if lastAt}<span>Last active {age(lastAt)}</span>{/if}
		</p>
	</div>

	{#snippet src(text: string)}<span class="src">{text}</span>{/snippet}
	<div class="tiles">
		<section class="tile">
			<h2>Threads{@render src('the forum')}</h2>
			<div class="box">
				{#if data.topics.length}
					<ul class="tl">{#each data.topics.slice(0, 4) as t (t.id)}
						<li>{#if t.people[0]}<Avatar author={asProfile(t.people[0])} size={26} />{/if}<div><a href="/groups/{g.slug}/{t.id}"><b>{t.title}</b></a><span>{plural(t.posts, 'post')} · {age(t.lastAt)}</span></div></li>
					{/each}</ul>
				{:else}<p class="empty-tile">No threads yet.</p>{/if}
			</div>
			<a class="tile-more" href="#all">All {plural(g.topicCount, 'thread')}</a>
		</section>
		<section class="tile">
			<h2>Chat{@render src('Colibri')}</h2>
			<div class="box"><p class="empty-tile">No chat yet. Each working group will get its own Colibri channel, and the latest of its chat will show here.</p></div>
		</section>
		<section class="tile">
			<h2>Updates{@render src(b.updates.length ? 'the forum' : 'Leaflet')}</h2>
			<div class="box">
				{#if b.updates.length}
					<ul class="tl">{#each b.updates as t (t.id)}
						<li>{#if t.people[0]}<Avatar author={asProfile(t.people[0])} size={26} />{/if}<div><a href="/groups/{g.slug}/{t.id}"><b>{t.title}</b></a><span>{t.people[0] ? displayName(asProfile(t.people[0])) : ''} · {age(t.lastAt)}</span></div></li>
					{/each}</ul>
				{:else}<p class="empty-tile">Leads can publish wrap-ups to a standard.site publication, such as Leaflet, to say what has happened so far and what's next.</p>{/if}
			</div>
		</section>
		<section class="tile">
			<h2>Schedule{@render src('atmosphere.community')}</h2>
			<div class="box">
				<div class="cal">
					<b>{monthName}</b>
					<div class="cal-g">
						{#each ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as d, i (i)}<i>{d}</i>{/each}
						{#each cells as d, i (i)}<span class:today={d === now.getUTCDate()} class:evd={evDays.has(d)}>{d || ''}</span>{/each}
					</div>
				</div>
				{#if upcoming.length || lastEvent}
					<ul class="tl next">{#each upcoming.length ? upcoming : [lastEvent!] as e (e.url)}
						<li><span class="ev-date"><small>{day(e.startsAt, { month: 'short' })}</small><b>{new Date(e.startsAt).getUTCDate()}</b></span><div><a href={e.url} target="_blank" rel="noopener"><b>{e.name}</b></a><span>{upcoming.length ? day(e.startsAt, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : `Last one, ${day(e.startsAt, { year: 'numeric' })}`}{e.location ? ` · ${e.location}` : ''}</span></div></li>
					{/each}</ul>
				{:else}<p class="empty-tile small">Link a Smoke Signal calendar for the group's calls and meetups.</p>{/if}
			</div>
		</section>
		<section class="tile">
			<h2>Docs{@render src('lichen.wiki')}</h2>
			<div class="box">
				{#if b.docs.length}
					<ul class="tl">{#each b.docs as d (d.slug)}
						<li><Icon name="book" size={16} /><div><a href="/wiki/{d.slug}"><b>{d.title}</b></a><span>{d.updatedAt ? `edited ${age(d.updatedAt)}` : ''}{d.edits > 1 ? ` · ${plural(d.edits, 'version')}` : ''}</span></div></li>
					{/each}</ul>
				{:else}<p class="empty-tile">Link wiki pages on lichen.wiki for the charter, notes and how-tos.</p>{/if}
			</div>
		</section>
		<section class="tile">
			<h2>Tasks{@render src('Tangled')}</h2>
			<div class="box"><p class="empty-tile">Link a Tangled repo, and its issues show up here as the group's tasks.</p></div>
		</section>
	</div>
	<section class="links">
		<h2>Links{@render src('Semble')}</h2>
		<p class="empty-tile row">Link a Semble collection for the group's bookmarks.</p>
	</section>
	<h2 class="all" id="all">All threads</h2>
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
		<section><h2>Leads</h2><p>No leads named yet. A group's leads will come from its Atmosphere Group, and show here with who to ask.</p></section>
		{#if data.posting.length}
			<section><h2>Active members</h2>
				<ul>{#each data.posting.slice(0, 8) as p (p.username)}<li><Avatar author={asProfile(p)} size={18} /><a class="grow" href={profileHref(p, forum)} target="_blank" rel="noopener">{displayName(asProfile(p))}</a></li>{/each}</ul>
				{#if data.posting.length > 8}<p>and {plural(data.posting.length - 8, 'other')}</p>{/if}
			</section>
		{:else}
			<section><h2>Active members</h2><p>No one has posted yet.</p></section>
		{/if}
		{#if data.members}<section><h2>Members</h2><p>{plural(data.members.total, 'member')} on the forum.</p></section>{/if}
		<section><h2>Prototype</h2><p>Threads are read from the <a href={forum} target="_blank" rel="noopener">Atmosphere forum</a>, docs from the wiki and events from atmosphere.community, until working groups are Atmosphere Groups with tools of their own.</p></section>
	</div>
</Side>

<style>
	.intro { padding: 18px calc(var(--head-x) + 15px) 8px 15px; }
	.intro p { margin: 0 0 8px; max-width: 70ch; color: var(--text-2); line-height: 1.55; }
	.intro .meta { font-size: 13px; color: var(--muted); }
	.intro .meta { display: flex; flex-wrap: wrap; gap: 6px 18px; }
	.intro .meta span { display: inline-flex; align-items: center; gap: 6px; }
	.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 22px 18px; padding: 10px calc(var(--head-x) + 15px) 0 15px; }
	.tile, .links { min-width: 0; display: flex; flex-direction: column; }
	.tile h2, .links h2 { display: flex; align-items: baseline; gap: 8px; margin: 0 0 8px; font-size: 15px; font-weight: 600; }
	.src { font-size: 12px; font-weight: 400; color: var(--muted); }
	.box { height: 250px; overflow: hidden; padding: 14px; border: 1px solid var(--border); border-radius: 10px; display: flex; flex-direction: column; }
	.tile-more { margin-top: 6px; font-size: 12.5px; color: var(--muted); text-decoration: underline; text-decoration-color: var(--border); text-underline-offset: 3px; align-self: flex-start; }
	.tile-more:hover { color: var(--text); }
	.empty-tile { margin: auto; text-align: center; padding: 0 10px; font-size: 13px; color: var(--muted); line-height: 1.5; }
	.empty-tile.small { margin: 12px 0 0; font-size: 12.5px; }
	.empty-tile.row { margin: 0; padding: 14px; border: 1px dashed var(--border); border-radius: 10px; text-align: left; }
	.tl { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
	.tl li { display: flex; gap: 10px; align-items: flex-start; min-width: 0; }
	.tl li > :global(svg) { flex: none; margin-top: 2px; color: var(--muted); }
	.tl li > div { min-width: 0; display: grid; gap: 1px; }
	.tl a { color: inherit; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.tl b { font-size: 13.5px; font-weight: 600; }
	.tl a:hover b { text-decoration: underline; text-decoration-color: var(--border); text-underline-offset: 3px; }
	.tl span { font-size: 12px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
	.cal > b { display: block; text-align: center; font-size: 13px; margin-bottom: 6px; }
	.cal-g { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; font-size: 11.5px; }
	.cal-g i { font-style: normal; color: var(--muted); font-size: 10.5px; }
	.cal-g span { position: relative; padding: 2px 0; border-radius: 4px; color: var(--text-2); }
	.cal-g span.today { box-shadow: inset 0 0 0 1px var(--text); }
	.cal-g span.evd::after { content: ''; position: absolute; left: 50%; bottom: 0; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: var(--accent); }
	.tl.next { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--border); gap: 8px; }
	.ev-date { flex: none; width: 32px; display: grid; justify-items: center; line-height: 1.1; border: 1px solid var(--border); border-radius: 6px; padding: 2px 0; }
	.ev-date small { font-size: 9.5px; text-transform: uppercase; color: var(--muted); }
	.ev-date b { font-size: 13px; }
	.links { padding: 24px calc(var(--head-x) + 15px) 0 15px; }
	h2.all { padding: 28px 15px 4px; margin-top: 0; margin-bottom: 0; font-size: 15px; font-weight: 600; }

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
