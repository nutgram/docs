import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {loadSite} from './site.mjs';
import {loadSkills, skillFileUrl, writeAgentSkills} from './skills.mjs';
import {llmsFullTxt, llmsTxt} from './llms.mjs';

/**
 * Writes everything AI agents read into the build directory:
 * - a Markdown copy of each page of the last docs version, next to its HTML page;
 * - /llms.txt and /llms-full.txt;
 * - /.well-known/agent-skills/ (Agent Skills Discovery).
 */
export async function build({siteDir, siteConfig, docsContent, outDir, options, logger}) {
    const site = await loadSite({docsContent, siteDir, siteConfig, warn: logger.warn});
    const skills = await loadSkills(path.resolve(siteDir, options.skillsDir));
    const bestPractices = await loadBestPractices({site, skills, file: options.bestPractices});

    for (const page of site.pages) {
        await mkdir(path.dirname(path.join(outDir, page.markdownPath)), {recursive: true});
        await writeFile(path.join(outDir, page.markdownPath), page.markdown);
    }

    await writeFile(path.join(outDir, 'llms.txt'), llmsTxt({site, skills, bestPractices}));
    await writeFile(path.join(outDir, 'llms-full.txt'), llmsFullTxt({site}));
    await writeAgentSkills({skills, outDir});

    logger.info(`${site.pages.length} pages and ${skills.length} skills published to /llms.txt and /.well-known/agent-skills/`);
}

/**
 * The best practices are a file of a skill (e.g. "nutgram/references/best-practices.md"),
 * also listed on their own in llms.txt. Their description is the first paragraph after the title.
 */
async function loadBestPractices({site, skills, file}) {
    const [name, ...rest] = file.split('/');
    const skill = skills.find(candidate => candidate.name === name);
    const skillFile = rest.join('/');

    if (!skill?.files.includes(skillFile)) {
        throw new Error(`The best practices file "${file}" is not a file of a skill.`);
    }

    const markdown = await skill.content(skillFile);
    const description = markdown.split(/\n\s*\n/).map(block => block.trim()).find(block => block && !block.startsWith('#')) ?? '';

    return {description: description.replace(/\s+/g, ' '), url: skillFileUrl(site.url, skill, skillFile)};
}
