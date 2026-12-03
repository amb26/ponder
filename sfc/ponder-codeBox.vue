<script>
"use strict";

// A box of runnable code - a sample which loads what it needs itself, e.g. by `import fluid from
// "https://unpkg.com/infusion-6@6.7.3/dist/FluidCell.mjs"`, run as a module whenever "Run it" is pressed, with what it
// logs shown beside it. Placed in content as an island, its code written as its interior, e.g.
//     <pre fluid-layers="ponder.codeBox">
//     console.log("Hello");
//     </pre>
// A <pre>, since markdown takes it as markup up to its closing tag, blank lines and all. Within it, "<" and "&" are
// written as "&lt;" and "&amp;". The code may instead be given as `code` in its potentia
// Rendered statically, the box shows the code alone. In the browser, as the page boots, it is booted as part of the
// page's own component tree, as every island is - so that rendering the page afresh renders it afresh too.

fluid.def("ponder.codeBox", {
    $layers: "fluid.component",
    // {String} The sample's code, a JavaScript module - by default, the interior of the element placing it
    code: "{self}.interiorText",
    // The box is as tall as its code
    rows: "$compute:ponder.codeBox.countLines({self}.code)",
    controller: {
        $bindable: {
            bind: "ponder.codeBox.bind({self}.view.renderedContainer)",
            unbind: "ponder.codeBox.unbind({boundValue})"
        }
    }
});

fluid.registerNamespace("ponder.codeBox");

// Counter used to mint unique global keys for each run's console shim, so that the code's `console` resolves to the
// shim without the real global console ever being touched
ponder.codeBox.shimCounter = 0;

/**
 * Count the lines of a String, at least 1
 * @param {String} text - The text
 * @return {Number} Its number of lines
 */
ponder.codeBox.countLines = function (text) {
    return Math.max(String(text).split("\n").length, 1);
};

/**
 * Format a single console argument into a String for display
 * @param {any} value - The value passed to a console method - a string, an Error, or any other value
 * @return {String} A readable representation of the value
 */
ponder.codeBox.formatArg = function (value) {
    let togo;
    if (typeof(value) === "string") {
        togo = value;
    } else if (value instanceof Error) {
        togo = value.stack || String(value);
    } else {
        try {
            togo = JSON.stringify(value, null, 2);
        } catch (e) {
            togo = String(value);
        }
    }
    return togo;
};

/**
 * Append a line of output to a results panel
 * @param {Element} panel - The results panel
 * @param {String} line - The formatted text of the line
 * @param {String} kind - "log" or "error", a modifier of its class for styling
 */
ponder.codeBox.appendOutput = function (panel, line, kind) {
    const entry = panel.ownerDocument.createElement("div");
    entry.className = "fluid-code-box-output-line fluid-code-box-output-" + kind;
    entry.textContent = line;
    panel.appendChild(entry);
};

/**
 * Make a console-shaped object whose methods append to a panel, and pass through to the real console
 * @param {Element} panel - The results panel
 * @return {Object} An object with methods log, info, warn and error
 */
ponder.codeBox.makeConsoleShim = function (panel) {
    const method = (kind, forward) => function (...args) {
        ponder.codeBox.appendOutput(panel, args.map(ponder.codeBox.formatArg).join(" "), kind);
        console[forward](...args);
    };
    return {
        log: method("log", "log"),
        info: method("log", "info"),
        warn: method("log", "warn"),
        error: method("error", "error")
    };
};

/**
 * Rewrite relative module specifiers, those beginning "./" or "../", as absolute URLs resolved against the page -
 * since the code is loaded from a `blob:` URL, against which they can't be resolved. Bare and absolute specifiers
 * are left alone
 * @param {String} source - The module's source
 * @param {String} baseUrl - The URL to resolve them against, e.g. `document.baseURI`
 * @return {String} The source, its relative specifiers made absolute
 */
ponder.codeBox.resolveImports = function (source, baseUrl) {
    // The specifier slot of import ... from "X", import "X", export ... from "X" and import("X") - the specifier in
    // group 2, its quote in group 1
    const pattern = /(?:\b(?:import|export)\b[^"'`;]*?\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)(["'])([^"'`\n]+)\1/g;
    return source.replace(pattern, function (match, quote, specifier) {
        let togo = match;
        if (specifier.startsWith("./") || specifier.startsWith("../")) {
            const prefixLength = match.length - (specifier.length + 2);
            togo = match.substring(0, prefixLength) + quote + new URL(specifier, baseUrl).href + quote;
        }
        return togo;
    });
};

/**
 * Run code as a module from a `blob:` URL, with a local `console` bound to a shim writing into the results panel
 * @param {String} source - The module's source
 * @param {Element} panel - The results panel, which receives what it logs, and any error it throws
 * @return {Promise} Resolves once the module has run, or its error has been reported
 */
ponder.codeBox.run = function (source, panel) {
    panel.textContent = "";
    ponder.codeBox.shimCounter++;
    const key = "__ponderCodeBoxConsole_" + ponder.codeBox.shimCounter;
    globalThis[key] = ponder.codeBox.makeConsoleShim(panel);
    const wrapped = "const console = globalThis[\"" + key + "\"];\n" + ponder.codeBox.resolveImports(source, document.baseURI);
    const url = URL.createObjectURL(new Blob([wrapped], {type: "text/javascript"}));
    return import(/* webpackIgnore: true */ url).catch(error => {
        ponder.codeBox.appendOutput(panel, ponder.codeBox.formatArg(error), "error");
    }).finally(() => {
        URL.revokeObjectURL(url);
        delete globalThis[key];
    });
};

/**
 * Bind the box's buttons - running its code, as it stands in the editor, and copying it to the clipboard. Nothing is
 * bound in a document rendered statically, e.g. a page built by wend
 * @param {Element} root - The box's rendered container
 * @return {Object} The state of the binding, `{root, listeners}`
 */
ponder.codeBox.bind = function (root) {
    const state = {root, listeners: []};
    if (!fluid.isOutputDocument(root.ownerDocument)) {
        const textarea = root.querySelector("textarea");
        const panel = root.querySelector(".fluid-code-box-results-panel");
        const listen = (selector, listener) => {
            const element = root.querySelector(selector);
            element.addEventListener("click", listener);
            state.listeners.push({element, listener});
        };
        listen(".fluid-code-box-run", () => ponder.codeBox.run(textarea.value, panel));
        listen(".fluid-code-box-copy", () => navigator.clipboard.writeText(textarea.value));
    }
    return state;
};

/**
 * Unbind the box's buttons
 * @param {Object} state - The state of the binding, as returned by `bind`
 */
ponder.codeBox.unbind = function (state) {
    state.listeners.forEach(({element, listener}) => element.removeEventListener("click", listener));
};
</script>

<template>
    <div class="fluid-code-box-wrapper">
        <div class="fluid-code-box-editor">
            <div class="fluid-code-box-editor-frame">
                <textarea class="fluid-code-box" spellcheck="false" cols="80" rows="@{rows}">@{code}</textarea>
                <button type="button" class="fluid-code-box-copy" aria-label="Copy code to clipboard" title="Copy to clipboard">
                    <i class="fa fa-clone" aria-hidden="true"></i>
                </button>
            </div>
            <button type="button" class="fluid-code-box-run">Run it</button>
        </div>
        <div class="fluid-code-box-results">
            <div class="fluid-code-box-results-header">Results</div>
            <div class="fluid-code-box-results-panel"></div>
        </div>
    </div>
</template>

<style>
.fluid-code-box-wrapper {
    display: flex;
    gap: 1em;
    align-items: flex-start;
    margin: 1em 0;
}

/* The box is rendered onto the <pre> placing it, whose styling as a block of code is undone */
pre.fluid-code-box-wrapper {
    white-space: normal;
    font-family: inherit;
    font-size: inherit;
    background: none;
    border: none;
    padding: 0;
    overflow: visible;
    word-break: normal;
}

.fluid-code-box-wrapper .fa {
    font-size: 14px;
}

.fluid-code-box-editor {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
}

.fluid-code-box-editor textarea.fluid-code-box {
    font-family: "Consolas", monospace;
    font-size: 0.9em;
    padding: 0.5em;
}

.fluid-code-box-editor-frame {
    position: relative;
    display: inline-block;
}

.fluid-code-box-copy {
    position: absolute;
    top: 0.4em;
    right: 0.4em;
    border: none;
    background: transparent;
    padding: 0.25em 0.4em;
    cursor: pointer;
    color: #666;
    font-size: 0.95em;
    line-height: 1;
    border-radius: 3px;
}

.fluid-code-box-copy:hover {
    color: #000;
    background: rgba(0, 0, 0, 0.06);
}

.fluid-code-box-copy:focus-visible {
    outline: 2px solid #4a90e2;
    outline-offset: 1px;
}

.fluid-code-box-run {
    align-self: flex-start;
    padding: 0.1em 0.6em;
    cursor: pointer;
}

.fluid-code-box-results {
    flex: 1;
    min-width: 20em;
    border: 1px solid #ccc;
    background: #f7f7f7;
    font-family: "Consolas", monospace;
    font-size: 0.9em;
}

.fluid-code-box-results-header {
    padding: 0.4em 0.6em;
    background: #e4e4e4;
    border-bottom: 1px solid #ccc;
    font-weight: bold;
}

@media (prefers-color-scheme: dark) {
    .fluid-code-box-results-header {
        background: #505050;
    }
    .fluid-code-box-results {
        background: #222;
    }
}

.fluid-code-box-results-panel {
    padding: 0.5em 0.6em;
    min-height: 4em;
    white-space: pre-wrap;
}

.fluid-code-box-output-line {
    padding: 0.1em 0;
}

.fluid-code-box-output-error {
    color: #b00020;
}
</style>
