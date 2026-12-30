<script lang="ts">
	// The wiki page editor (src/lib/editor/wiki-editor.ts), loaded in the browser once the page is up.
	// The page's own scroller scrolls the text, and the toolbar sticks to the bottom of the view.
	import { onMount } from 'svelte';
	import type { EditorMode } from '#lib/editor/wiki-editor.ts';

	let { doc, pages, onChange, reset = 0 }: {
		doc: string; pages: { slug: string; title: string }[]; onChange: (text: string) => void;
		/** Change it to put `doc` back in the editor, as Discard changes does. */
		reset?: number;
	} = $props();

	const MODE = 'wiki-editor-mode';
	let root: HTMLDivElement;
	let editor: Awaited<ReturnType<typeof import('#lib/editor/wiki-editor.ts').mount>> | undefined = $state();

	onMount(() => {
		let gone = false;
		import('#lib/editor/wiki-editor.ts').then(({ mount }) => {
			if (gone) return;
			const mode = (localStorage.getItem(MODE) as EditorMode | null) ?? 'live';
			editor = mount(root, { doc, pages, onChange, mode, onMode: (m) => localStorage.setItem(MODE, m) });
			editor.view.focus();
		});
		return () => { gone = true; editor?.destroy(); };
	});

	let seen = 0;
	$effect(() => {
		if (reset === seen || !editor) return;
		seen = reset;
		const { view } = editor;
		view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: doc } });
		view.focus();
	});
</script>

<div class="wed" bind:this={root}>
	{#if !editor}<p class="loading">{doc}</p>{/if}
</div>

<style>
	.wed { display: flex; flex-direction: column; min-height: calc(100dvh - 120px); font-size: 15px; }
	.loading { white-space: pre-wrap; color: var(--text-2); line-height: 1.6; margin: 0; }
	.wed :global(.wed-bar) { position: sticky; bottom: 0; z-index: 2; display: flex; align-items: center; gap: 2px; margin-top: auto; padding: 8px 0; border-top: 1px solid var(--border); background: var(--bg); }
	.wed :global(.wed-btn) { width: 30px; height: 30px; display: grid; place-items: center; border: 0; border-radius: 6px; background: none; color: var(--muted); cursor: pointer; }
	.wed :global(.wed-btn:hover) { background: var(--hover); color: var(--text); }
	.wed :global(.wed-btn svg) { width: 16px; height: 16px; }
	.wed :global(.wed-modes) { margin-left: auto; display: inline-flex; padding: 2px; border-radius: 7px; background: var(--surface-2); }
	.wed :global(.wed-mode) { border: 0; background: none; padding: 3px 10px; border-radius: 5px; font: inherit; font-size: 12.5px; color: var(--muted); cursor: pointer; }
	.wed :global(.wed-mode[aria-pressed='true']) { background: var(--bg); color: var(--text); box-shadow: 0 1px 2px var(--shadow); }
	.wed :global(.wed-pane) { flex: 1; }
	.wed :global(.cm-editor) { color: var(--text); }
	.wed :global(.cm-editor.cm-focused) { outline: none; }
	/* No scroller of its own: the page scrolls, so the scrollbar stays where it was when reading. */
	.wed :global(.cm-scroller) { overflow: visible; font-family: inherit; line-height: 1.6; }
	.wed :global(.cm-content) { padding: 0 0 24px; caret-color: var(--text); }
	.wed :global(.cm-line) { padding: 0; }
	.wed :global(.cm-activeLine) { background: none; }
	.wed :global(.wed-source .cm-scroller) { font-family: ui-monospace, monospace; font-size: 13.5px; line-height: 1.55; }
	.wed :global(.wed-source .cm-activeLine) { background: color-mix(in srgb, var(--muted) 6%, transparent); }
	.wed :global(.cm-cursor) { border-left-color: var(--text); }
	.wed :global(.cm-selectionBackground), .wed :global(.cm-focused .cm-selectionBackground) { background: var(--accent-soft) !important; }
	.wed :global(.cm-tooltip) { background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 6px; }
	.wed :global(.cm-placeholder) { color: var(--muted); }
	.wed :global(.wed-bullet) { color: var(--muted); }
	/* Live: blank lines take a paragraph's gap, not a whole line; headings get a little air above. */
	.wed :global(.wed-pane:not(.wed-source) .cm-line.wed-blank) { line-height: 13px; }
	.wed :global(.wed-pane:not(.wed-source) .cm-line.wed-h) { padding-top: 8px; padding-bottom: 2px; }
	.wed :global(.cm-line.wed-quote) { border-left: 3px solid var(--border); padding-left: 12px; color: var(--text-2); }
</style>
