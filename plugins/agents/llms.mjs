import {skillFileUrl} from './skills.mjs';

/**
 * The llms.txt index (https://llmstxt.org): one link per page, to its Markdown copy.
 */
export function llmsTxt({site, skills, bestPractices}) {
    const lines = [
        `# ${site.title}`,
        '',
        `> ${site.tagline} Documentation for ${site.title} ${site.version}.`,
        '',
        `Each link points to the Markdown version of a page. AI agents can install the agent skills listed at ${site.url}/.well-known/agent-skills/index.json.`,
    ];

    for (const section of site.sections) {
        lines.push('', `## ${section.title}`, '', ...section.pages.map(page => entry(page.title, page.markdownUrl, page.description)));
    }

    lines.push(
        '',
        '## Agent skills',
        '',
        entry('Best practices', bestPractices.url, bestPractices.description),
        ...skills.map(skill => entry(`Skill: ${skill.name}`, skillFileUrl(site.url, skill, 'SKILL.md'), skill.description)),
        '',
        '## Optional',
        '',
        entry('Full documentation', `${site.url}/llms-full.txt`, 'Every page above in a single Markdown file.'),
    );

    return lines.join('\n') + '\n';
}

/**
 * Every page of the docs in one file, in sidebar order.
 */
export function llmsFullTxt({site}) {
    return [`# ${site.title} ${site.version} documentation\n\n> ${site.tagline}`, ...site.pages.map(page => page.markdown.trim())]
        .join('\n\n---\n\n') + '\n';
}

function entry(title, url, description) {
    return `- [${title}](${url})${description ? `: ${description}` : ''}`;
}
