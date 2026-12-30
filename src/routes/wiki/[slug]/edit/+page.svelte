<script lang="ts">
	import TopBar from '#lib/components/TopBar.svelte';
	import Side from '#lib/components/Side.svelte';
	import WikiEditor from '#lib/components/WikiEditor.svelte';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// Saving isn't built yet: a draft is kept in this tab (sessionStorage) until it's discarded.
	const key = $derived(`wiki-draft:${data.page.slug}`);
	let draft = $state<string | undefined>();
	let ready = $state(false);
	let reset = $state(0);
	const changed = $derived(draft !== undefined && draft !== data.markdown);

	onMount(() => {
		draft = sessionStorage.getItem(key) ?? undefined;
		ready = true;
	});
	function onChange(text: string) {
		draft = text;
		if (text === data.markdown) sessionStorage.removeItem(key);
		else sessionStorage.setItem(key, text);
	}
	function discard() {
		sessionStorage.removeItem(key);
		draft = undefined;
		reset++;
	}
</script>

<svelte:head><title>Editing {data.page.title} · Wiki · {data.community?.name}</title></svelte:head>

<TopBar title={data.page.title} under={{ icon: 'book', label: 'editing', href: `/wiki/${encodeURIComponent(data.page.slug)}` }}>
	{#snippet actions()}
		{#if changed}
			<button class="btn ghost small" onclick={discard}>Discard changes</button>
		{:else}
			<a class="btn ghost small" href="/wiki/{encodeURIComponent(data.page.slug)}">Done</a>
		{/if}
		<button class="btn small" disabled title="Saving isn't built yet">Save</button>
	{/snippet}
</TopBar>

<div class="board">
	<div class="page">
		{#if ready}
			<WikiEditor doc={draft ?? data.markdown} pages={data.pages} {onChange} {reset} />
		{/if}
	</div>
</div>
<Side>
	<div class="ctx">
		<section><h2>Markdown</h2><p>**bold**, *italic*, ## heading, [text](url). Type [[ to link another page. Live formats as you type; Source shows the plain text.</p></section>
		<section><h2>Saving</h2><p>Not built yet: your changes stay in this tab. To publish them, <a href={data.page.url} target="_blank" rel="noopener">edit on lichen.wiki</a>.</p></section>
	</div>
</Side>

<style>
	.page { padding: 16px calc(var(--head-x) + 15px) 0 15px; }
</style>
