"use strict";

// How ESLint lints ponder - Infusion 6's own configuration, @fluid-project/eslint-config-infusion-6, with fluid-lint's
// checks of the runes and layer records of its SFCs, and what is particular to the files of this site. This replaces
// .eslintrc.json, which extended eslint-config-fluid for ESLint 8. Run by: npm run lint

const infusion = require("@fluid-project/eslint-config-infusion-6");

module.exports = [{
    name: "ponder/ignored",
    ignores: [
        // Third-party code, as Infusion's lib directories are
        "**/lib/**",
        // The published site, built from these sources
        "docs/**",
        // weblogo, an application written long before Infusion 6 and its conventions, which was never linted, and is
        // published as it is
        "static/weblogo/**"
    ]
}, ...infusion.recommended, {
    // The files run by node
    name: "ponder/node",
    files: ["*.js"],
    ...infusion.node
}];
