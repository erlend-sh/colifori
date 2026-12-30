// A wiki page editor like lichen.wiki's: CodeMirror 6 with markdown, a small toolbar
// (bold, italic, heading, link, image), [[ page-link completion, and a live preview beside it.
import { EditorView, basicSetup } from 'codemirror';
import { keymap, placeholder } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { markdown } from '@codemirror/lang-markdown';
import { autocompletion } from '@codemirror/autocomplete';
import { Marked } from 'marked';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const md = new Marked({ gfm: true, breaks: false });
md.use({ renderer: { html: ({ text }) => esc(text) } });

function wrap(view, before, after) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to);
  view.dispatch({ changes: { from, to, insert: before + text + after }, selection: { anchor: from + before.length, head: from + before.length + text.length } });
  view.focus();
}
function linePrefix(view, prefix) {
  const line = view.state.doc.lineAt(view.state.selection.main.from);
  view.dispatch({ changes: line.text.startsWith(prefix) ? { from: line.from, to: line.from + prefix.length, insert: '' } : { from: line.from, insert: prefix } });
  view.focus();
}
function link(view) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to) || 'link text';
  view.dispatch({ changes: { from, to, insert: `[${text}](url)` } });
  const at = from + text.length + 3;
  view.focus();
  view.dispatch({ selection: { anchor: at, head: at + 3 } });
}
const svg = (b) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const TOOLS = [
  ['Bold', svg('<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7z"/><path d="M7 12h7a3.5 3.5 0 0 1 0 7H7z"/>'), (v) => wrap(v, '**', '**')],
  ['Italic', svg('<line x1="15" y1="5" x2="9" y2="19"/><line x1="13" y1="5" x2="19" y2="5"/><line x1="5" y1="19" x2="11" y2="19"/>'), (v) => wrap(v, '*', '*')],
  ['Heading', svg('<path d="M6 5v14"/><path d="M18 5v14"/><path d="M6 12h12"/>'), (v) => linePrefix(v, '## ')],
  ['Link', svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'), link],
  ['Image', svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>'), (v) => wrap(v, '![', '](image url)')]
];

/** Mounts the editor in `root`. pages: [{slug, title}] for [[ completion. onLink(slug) for links in the preview. */
export function mount(root, { doc, pages = [], onChange, onLink }) {
  root.innerHTML = '';
  const bar = document.createElement('div'); bar.className = 'wed-bar';
  const split = document.createElement('div'); split.className = 'wed-split';
  const pane = document.createElement('div'); pane.className = 'wed-pane';
  const side = document.createElement('div'); side.className = 'wed-pane wed-pane-preview';
  side.innerHTML = '<div class="wed-pane-header">Preview</div>';
  const preview = document.createElement('div'); preview.className = 'wed-preview mu-doc';
  side.appendChild(preview); split.append(pane, side); root.append(bar, split);

  const render = (text) => {
    const html = md.parse(text.replace(/\[\[([^\]|\n]+)(?:\|([^\]\n]+))?\]\]/g, (m, s, label) => `[${label || s}](#wiki:${encodeURIComponent(s.trim())})`));
    preview.innerHTML = html;
  };
  preview.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a) return;
    const h = a.getAttribute('href') || '';
    e.preventDefault();
    if (h.startsWith('#wiki:') && onLink) onLink(decodeURIComponent(h.slice(6)));
    else if (/^\/([a-z]{2}\/)?wiki\//.test(h) && onLink) onLink(decodeURIComponent(h.replace(/[#?].*$/, '').replace(/\/+$/, '').split('/').pop()));
    else if (/^https?:/.test(h)) window.open(h, '_blank', 'noopener');
  });
  const wikiLinks = (ctx) => {
    const m = ctx.matchBefore(/\[\[[^[\]\n]*$/);
    if (!m) return null;
    return { from: m.from + 2, options: pages.map((p) => ({ label: p.slug, detail: p.title, apply: (view, c, from, to) => {
      const close = view.state.sliceDoc(to, to + 2) === ']]';
      const insert = close ? p.slug : `${p.slug}]]`;
      view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + p.slug.length + 2 } });
    } })), validFor: /^[^[\]\n]*$/ };
  };
  let timer;
  const view = new EditorView({
    doc,
    parent: pane,
    extensions: [
      basicSetup, keymap.of([indentWithTab]), markdown({ completeHTMLTags: false }), EditorView.lineWrapping,
      autocompletion({ override: [wikiLinks] }), placeholder('Write in markdown…'),
      EditorView.updateListener.of((u) => { if (!u.docChanged) return; clearTimeout(timer); timer = setTimeout(() => { const t = u.state.doc.toString(); render(t); onChange?.(t); }, 120); })
    ]
  });
  for (const [title, icon, act] of TOOLS) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wed-btn'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = icon;
    b.addEventListener('click', () => act(view)); bar.appendChild(b);
  }
  render(doc);
  return { view, value: () => view.state.doc.toString(), destroy: () => view.destroy() };
}
