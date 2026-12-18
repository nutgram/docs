const path = require('node:path');
const {pathToFileURL} = require('node:url');
const logger = require('@docusaurus/logger').default;

/**
 * Publishes the docs, the agent skills and the best practices for AI agents at build time:
 * llms.txt, a Markdown copy of each page and an Agent Skills Discovery index.
 * See build.mjs for the output, and docs/configuration/ai.md for how agents use it.
 *
 * @param {import('@docusaurus/types').LoadContext} context
 * @param {{skillsDir?: string, bestPractices?: string}} options
 *   skillsDir: folder of the skills, relative to the site (default "skills");
 *   bestPractices: the best practices file, relative to skillsDir (default "nutgram/references/best-practices.md").
 */
module.exports = function agentsPlugin(context, options) {
    let docsContent;

    return {
        name: 'nutgram-agents',

        allContentLoaded({allContent}) {
            docsContent = allContent['docusaurus-plugin-content-docs'].default;
        },

        async postBuild({outDir}) {
            // The build modules are ES modules; load them natively rather than through Docusaurus' module loader.
            const {build} = await import(pathToFileURL(path.join(__dirname, 'build.mjs')).href);

            await build({
                siteDir: context.siteDir,
                siteConfig: context.siteConfig,
                docsContent,
                outDir,
                options: {
                    skillsDir: 'skills',
                    bestPractices: 'nutgram/references/best-practices.md',
                    ...options,
                },
                logger: {
                    warn: message => logger.warn(`[agents] ${message}`),
                    info: message => logger.info(`[agents] ${message}`),
                },
            });
        },
    };
};
