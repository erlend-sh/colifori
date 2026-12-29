<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	type Ev = (typeof data.upcoming)[number];

	// Times render in UTC on the server, then in the reader's own time zone once the page is running.
	let local = $state(false);
	$effect(() => { local = true; });
	const tz = $derived(local ? undefined : 'UTC');
	const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en', { timeZone: tz, ...o });
	const zone = $derived(local ? (new Intl.DateTimeFormat('en', { timeZoneName: 'short' }).formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value ?? '') : 'UTC');
	const parts = (iso: string) => ({ day: fmt(iso, { day: 'numeric' }), mon: fmt(iso, { month: 'short' }), wd: fmt(iso, { weekday: 'short' }), time: fmt(iso, { hour: 'numeric', minute: '2-digit' }) });
	const days = (e: Ev) => (e.endsAt ? Math.round((Date.parse(e.endsAt) - Date.parse(e.startsAt)) / 864e5) : 0);

	// This week, then by month (with the year once it isn't this year's).
	const groups = $derived.by(() => {
		const out: [string, Ev[]][] = [];
		const year = new Date(data.now).getUTCFullYear();
		for (const e of data.upcoming) {
			const t = Date.parse(e.startsAt), d = new Date(t);
			const key = t - data.now < 7 * 864e5 ? 'This week' : d.toLocaleString('en', { month: 'long', timeZone: 'UTC', ...(d.getUTCFullYear() !== year ? { year: 'numeric' } : {}) });
			(out.find((g) => g[0] === key) ?? out[out.push([key, []]) - 1])[1].push(e);
		}
		return out;
	});

	// The side calendar: this month, with a dot on each day that has an event.
	const cal = $derived.by(() => {
		const now = new Date(data.now), y = now.getUTCFullYear(), m = now.getUTCMonth();
		const on = new Set([...data.upcoming, ...data.recent].map((e) => new Date(e.startsAt)).filter((d) => d.getUTCFullYear() === y && d.getUTCMonth() === m).map((d) => d.getUTCDate()));
		const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
		return { month: now.toLocaleString('en', { month: 'long', timeZone: 'UTC' }), lead, cells: Array.from({ length: len }, (_, i) => ({ d: i + 1, has: on.has(i + 1), today: i + 1 === now.getUTCDate() })) };
	});
	const next = $derived(data.upcoming.find((e) => Date.parse(e.startsAt) > data.now));
	const inDays = (iso: string) => { const d = Math.floor((Date.parse(iso) - data.now) / 864e5); return d < 1 ? 'Today' : d === 1 ? 'Tomorrow' : `In ${d} days`; };
	const sourceHost = $derived(new URL(data.source).host);
</script>

<svelte:head><title>Events · {data.community?.name}</title></svelte:head>

<TopBar icon="calendar" title="events" />

{#snippet card(e: Ev)}
	{@const p = parts(e.startsAt)}
	<li>
		<a class="ev" href={e.url} target="_blank" rel="noopener">
			<span class="date" aria-hidden="true"><b>{p.day}</b><small>{p.mon}</small></span>
			<span class="body">
				<span class="name">{e.name}</span>
				<span class="meta">
					<time datetime={e.startsAt}>{p.wd} {p.time} {zone}</time>{#if days(e) >= 1}<span class="dot">·</span><span>{days(e) + 1} days</span>{/if}
					{#if e.location}<span class="dot">·</span><span class="loc"><Icon size={12} name={e.location === 'Online' ? 'globe' : 'pinMap'} />{e.location}</span>{/if}
					{#if e.by}<span class="dot">·</span><span class="by">{#if e.by.avatar}<img src={e.by.avatar} alt="" width="14" height="14" loading="lazy" />{/if}@{e.by.handle}</span>{/if}
				</span>
				{#if e.description}<span class="desc">{e.description}</span>{/if}
			</span>
		</a>
	</li>
{/snippet}

<div class="board events">
	<p class="intro">Meetups, calls and conferences across the Atmosphere, from <a href={data.source} target="_blank" rel="noopener">{sourceHost}</a>.</p>
	{#each groups as [label, list] (label)}
		<section class="group"><h2>{label}</h2><ol>{#each list as e (e.url)}{@render card(e)}{/each}</ol></section>
	{:else}
		<p class="empty">No upcoming events listed right now.</p>
	{/each}
	{#if data.later}<p class="later"><a href={data.source} target="_blank" rel="noopener">{data.later} more {data.later === 1 ? 'event' : 'events'} more than a year out</a></p>{/if}
	{#if data.recent.length}
		<section class="group past"><h2>Past two weeks</h2><ol>{#each data.recent as e (e.url)}{@render card(e)}{/each}</ol></section>
	{/if}
</div>

<Side>
	<div class="ctx">
		<section><h2>{cal.month}</h2>
			<div class="cal">
				{#each ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as wd, i (i)}<span class="wd">{wd}</span>{/each}
				{#each Array(cal.lead) as _, i (i)}<span></span>{/each}
				{#each cal.cells as c (c.d)}<span class:has={c.has} class:today={c.today}>{c.d}</span>{/each}
			</div>
		</section>
		{#if next}
			<section><h2>Next up</h2>
				<p><a class="next" href={next.url} target="_blank" rel="noopener">{next.name}</a></p>
				<p>{[inDays(next.startsAt), next.location].filter(Boolean).join(' · ')}</p>
			</section>
		{/if}
		<section><h2>Add an event</h2><p>List it on <a href="https://smokesignal.events" target="_blank" rel="noopener">Smoke Signal</a> or <a href="https://openmeet.net" target="_blank" rel="noopener">OpenMeet</a>, and it shows up on {sourceHost} and here.</p></section>
	</div>
</Side>

<style>
	.events { padding-bottom: 40px; }
	.events > .group { margin-left: 0; }
	.intro { margin: 14px 15px 4px var(--head-x); color: var(--muted); font-size: 14px; }
	.intro a { color: inherit; }
	.group h2 { margin: 22px 15px 4px var(--head-x); font-size: 12px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--muted); }
	ol { list-style: none; margin: 0; padding: 0; }
	.group li + li { border-top: 1px solid var(--border); margin-left: var(--head-x); }
	.group li + li .ev { margin-left: calc(-1 * var(--head-x)); }
	.ev { display: flex; gap: 14px; align-items: flex-start; padding: 12px 15px 12px var(--head-x); color: inherit; text-decoration: none; }
	.ev:hover { --band: color-mix(in srgb, var(--muted) 4%, transparent); background: var(--band); box-shadow: 0 0 0 100vmax var(--band); clip-path: inset(0 -100vmax); }
	.ev:hover .name { color: var(--accent); }
	.date { flex: none; width: 40px; display: flex; flex-direction: column; align-items: center; padding: 3px 0; border: 1px solid var(--border); border-radius: 8px; line-height: 1.1; }
	.date b { font-size: 16px; font-weight: 600; }
	.date small { font-size: 10.5px; text-transform: uppercase; letter-spacing: .04em; color: var(--muted); }
	.body { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
	.name { font-size: 15.5px; font-weight: 600; line-height: 1.3; }
	.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 0 6px; color: var(--muted); font-size: 13px; }
	.loc, .by { display: inline-flex; align-items: center; gap: 4px; }
	.loc :global(svg) { width: 12px; height: 12px; }
	.by img { border-radius: 50%; }
	.desc { color: var(--text-2); font-size: 14px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
	.past { opacity: .6; }
	.later { margin-top: 18px; font-size: 13px; color: var(--muted); }
	.later a { color: inherit; }
	.empty { color: var(--muted); padding: 18px 0; }
	.cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; text-align: center; font-variant-numeric: tabular-nums; max-width: 210px; }
	.cal span { position: relative; padding: 2px 0; border-radius: 4px; }
	.cal .wd { font-size: 10.5px; opacity: .7; }
	.cal .today { background: var(--hover); color: var(--text); font-weight: 600; }
	.cal .has::after { content: ''; position: absolute; left: 50%; bottom: 0; width: 4px; height: 4px; margin-left: -2px; border-radius: 50%; background: var(--accent); }
	.next { color: inherit; font-weight: 500; }
</style>
