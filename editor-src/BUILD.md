Built with esbuild from this folder (run inside a package with codemirror, @codemirror/lang-markdown,
@codemirror/autocomplete and @lezer/highlight installed):

    esbuild wiki-editor.entry.js e-view.js e-lang.js e-md.js e-extras.js --bundle --splitting --format=esm \
      --minify --legal-comments=none --alias:@codemirror/lang-html=./html-stub.js --outdir=out \
      --entry-names=[name] --chunk-names=wed-[hash]

Then copy out/wiki-editor.entry.js to wiki-editor.js and out/wed-*.js beside index.html.
The e-*.js entries only split CodeMirror into chunks small enough for the artifact checks.
