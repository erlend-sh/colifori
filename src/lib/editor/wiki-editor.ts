// A wiki page editor like lichen.wiki's, which uses the same parts: one pane of CodeMirror 6 with
// markdown. In Live mode (the default) markdown formats in place as you type, and its marks (**, #,
// [](url)) only show on the line you're editing; Source mode shows the plain text. A toolbar (bold,
// italic, heading, link, image, and Live/Source) sits below the text, and [[ completes page links.
// It runs in the browser only, so pages load it with a dynamic import.
import { EditorView, minimalSetup } from 'codemirror';
import { keymap, placeholder, Decoration, ViewPlugin, WidgetType, drawSelection, highlightActiveLine, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { Compartment, RangeSetBuilder } from '@codemirror/state';
import { indentWithTab, history, historyKeymap, defaultKeymap } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { syntaxTree, syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { autocompletion, closeBrackets, type Completion, type CompletionContext } from '@codemirror/autocomplete';
import { tags as t } from '@lezer/highlight';

const style = HighlightStyle.define([
  { tag: t.heading1, fontSize: '1.6em', fontWeight: '700' },
  { tag: t.heading2, fontSize: '1.35em', fontWeight: '650' },
  { tag: t.heading3, fontSize: '1.15em', fontWeight: '650' },
  { tag: [t.heading4, t.heading5, t.heading6], fontWeight: '650' },
  { tag: t.strong, fontWeight: '700' },
  { tag: t.emphasis, fontStyle: 'italic' },
  { tag: t.strikethrough, textDecoration: 'line-through' },
  { tag: t.link, color: 'var(--accent)' },
  { tag: t.url, color: 'var(--muted)' },
  { tag: t.monospace, fontFamily: 'var(--mono, monospace)', fontSize: '.9em', background: 'var(--surface-2)', borderRadius: '3px' },
  { tag: [t.processingInstruction, t.meta, t.contentSeparator], color: 'var(--muted)' },
  { tag: t.quote, color: 'var(--text-2)' }
]);

// Live mode: hide the marks of a construct unless the cursor is on one of its lines.
const HIDE = new Set(['HeaderMark', 'EmphasisMark', 'CodeMark', 'LinkMark', 'URL', 'StrikethroughMark']);
class Bullet extends WidgetType { toDOM(): HTMLElement { const s = document.createElement('span'); s.className = 'wed-bullet'; s.textContent = '•'; return s; } }
const hidden = Decoration.replace({});
const quoteLine = Decoration.line({ class: 'wed-quote' });
const blankLine = Decoration.line({ class: 'wed-blank' });
const headLine = Decoration.line({ class: 'wed-h' });
function liveDecos(view: EditorView) {
  const b = new RangeSetBuilder<Decoration>();
  const { state } = view;
  const active = new Set<number>();
  if (view.hasFocus) for (const r of state.selection.ranges) for (let l = state.doc.lineAt(r.from).number; l <= state.doc.lineAt(r.to).number; l++) active.add(l);
  const out: [number, number, Decoration][] = [];
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({ from, to, enter: (n) => {
      const line = state.doc.lineAt(n.from).number;
      if (/^ATXHeading[1-6]$/.test(n.name)) out.push([state.doc.lineAt(n.from).from, state.doc.lineAt(n.from).from, headLine]);
      if (n.name === 'Blockquote') { for (let l = line, last = state.doc.lineAt(n.to).number; l <= last; l++) { const ln = state.doc.line(l); out.push([ln.from, ln.from, quoteLine]); } }
      if (active.has(line)) return;
      if (n.name === 'QuoteMark') { let end = n.to; if (state.sliceDoc(end, end + 1) === ' ') end++; out.push([n.from, end, hidden]); return; }
      if (n.name === 'ListMark' && /^[-*+]$/.test(state.sliceDoc(n.from, n.to))) { out.push([n.from, n.to, Decoration.replace({ widget: new Bullet() })]); return; }
      if (!HIDE.has(n.name)) return;
      if (n.name === 'URL' && n.node.parent?.name !== 'Link' && n.node.parent?.name !== 'Image') return;
      let end = n.to;
      if (n.name === 'HeaderMark' && state.sliceDoc(end, end + 1) === ' ') end++;
      // A link's "(url)": hide the brackets around the URL too.
      out.push([n.from, end, hidden]);
    } });
  }
  // Blank lines between blocks get the page's paragraph gap, not a full line.
  for (const { from, to } of view.visibleRanges)
    for (let pos = from; pos <= to; ) {
      const ln = state.doc.lineAt(pos);
      if (!ln.text.trim() && !active.has(ln.number)) out.push([ln.from, ln.from, blankLine]);
      pos = ln.to + 1;
    }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let last = -1;
  for (const [f, e, d] of out) { if (f < last) continue; b.add(f, e, d); last = e; }
  return b.finish();
}
const live = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(v: EditorView) { this.decorations = liveDecos(v); }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.selectionSet || u.focusChanged || syntaxTree(u.startState) !== syntaxTree(u.state)) this.decorations = liveDecos(u.view); }
}, { decorations: (v) => v.decorations });

function wrap(view: EditorView, before: string, after: string) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to);
  view.dispatch({ changes: { from, to, insert: before + text + after }, selection: { anchor: from + before.length, head: from + before.length + text.length } });
  view.focus();
}
function linePrefix(view: EditorView, prefix: string) {
  const line = view.state.doc.lineAt(view.state.selection.main.from);
  view.dispatch({ changes: line.text.startsWith(prefix) ? { from: line.from, to: line.from + prefix.length, insert: '' } : { from: line.from, insert: prefix } });
  view.focus();
}
function link(view: EditorView) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to) || 'link text';
  view.dispatch({ changes: { from, to, insert: `[${text}](url)` } });
  const at = from + text.length + 3;
  view.focus();
  view.dispatch({ selection: { anchor: at, head: at + 3 } });
}
const svg = (b: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const TOOLS: [string, string, (v: EditorView) => void][] = [
  ['Bold', svg('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z"/><path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z"/>'), (v: EditorView) => wrap(v, '**', '**')],
  ['Italic', svg('<line x1="15" y1="5" x2="9" y2="19"/><line x1="13" y1="5" x2="19" y2="5"/><line x1="5" y1="19" x2="11" y2="19"/>'), (v: EditorView) => wrap(v, '*', '*')],
  ['Heading', svg('<path d="M6 5v14"/><path d="M18 5v14"/><path d="M6 12h12"/>'), (v: EditorView) => linePrefix(v, '## ')],
  ['Link', svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'), link],
  ['Image', svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'), (v: EditorView) => wrap(v, '![', '](image url)')]
];

export type EditorMode = 'live' | 'source';
export interface EditorOptions {
  doc: string;
  /** The wiki's pages, for [[ completion. */
  pages?: { slug: string; title: string }[];
  onChange?: (text: string) => void;
  mode?: EditorMode;
  onMode?: (mode: EditorMode) => void;
}

/** Mounts the editor in `root`. */
export function mount(root: HTMLElement, { doc, pages = [], onChange, mode = 'live', onMode }: EditorOptions) {
  root.innerHTML = '';
  const bar = document.createElement('div'); bar.className = 'wed-bar';
  const pane = document.createElement('div'); pane.className = 'wed-pane';
  root.append(pane, bar);
  const wikiLinks = (ctx: CompletionContext) => {
    const m = ctx.matchBefore(/\[\[[^[\]\n]*$/);
    if (!m) return null;
    return { from: m.from + 2, options: pages.map((p) => ({ label: p.slug, detail: p.title, apply: (view: EditorView, _c: Completion, from: number, to: number) => {
      const close = view.state.sliceDoc(to, to + 2) === ']]';
      view.dispatch({ changes: { from, to, insert: close ? p.slug : `${p.slug}]]` }, selection: { anchor: from + p.slug.length + 2 } });
    } })), validFor: /^[^[\]\n]*$/ };
  };
  const liveMode = new Compartment();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const view = new EditorView({
    doc,
    parent: pane,
    extensions: [
      minimalSetup, history(), drawSelection(), highlightActiveLine(), closeBrackets(),
      keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
      markdown({ completeHTMLTags: false }), syntaxHighlighting(style), EditorView.lineWrapping,
      autocompletion({ override: [wikiLinks] }), placeholder('Write in markdown…'),
      liveMode.of(mode === 'live' ? live : []),
      EditorView.updateListener.of((u) => { if (!u.docChanged) return; clearTimeout(timer); timer = setTimeout(() => onChange?.(u.state.doc.toString()), 120); })
    ]
  });
  for (const [title, icon, act] of TOOLS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wed-btn'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = icon;
    b.addEventListener('click', () => act(view)); bar.appendChild(b);
  }
  // Live / Source, as lichen.wiki has it.
  const modes = document.createElement('div'); modes.className = 'wed-modes'; modes.setAttribute('role', 'group'); modes.setAttribute('aria-label', 'Editor mode');
  const set = (m: EditorMode) => {
    mode = m;
    view.dispatch({ effects: liveMode.reconfigure(m === 'live' ? live : []) });
    for (const btn of modes.children as HTMLCollectionOf<HTMLElement>) btn.setAttribute('aria-pressed', String(btn.dataset.mode === m));
    pane.classList.toggle('wed-source', m === 'source');
    onMode?.(m);
  };
  for (const [m, label] of [['live', 'Live'], ['source', 'Source']] as const) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wed-mode'; b.dataset.mode = m; b.textContent = label;
    b.addEventListener('click', () => { set(m); view.focus(); }); modes.appendChild(b);
  }
  bar.appendChild(modes);
  set(mode);
  return { view, value: () => view.state.doc.toString(), destroy: () => view.destroy() };
}
