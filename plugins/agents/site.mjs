import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {mdxToMarkdown} from './markdown.mjs';

/**
 * Loads the last docs version as Markdown pages, grouped and ordered like the sidebar.
 *
 * @returns {Promise<{title: string, tagline: string, url: string, version: string, sections: {title: string, pages: Page[]}[], pages: Page[]}>}
 *
 * @typedef {object} Page
 * @property {string} title
 * @property {string} description
 * @property {string} markdownUrl  Markdown copy of the page
 * @property {string} markdownPath file of the Markdown copy, relative to the build directory
 * @property {string} markdown
 */
export async function loadSite({docsContent, siteDir, siteConfig, warn}) {
    const version = docsContent.loadedVersions.find(loaded => loaded.isLast);
    const origin = siteConfig.url.replace(/\/$/, '');
    const baseUrl = siteConfig.baseUrl;
    const siteUrl = origin + baseUrl.replace(/\/$/, '');
    const docs = version.docs.filter(doc => !doc.unlisted);

    // Permalinks include the base URL, the build directory does not.
    const sourceFile = doc => path.resolve(siteDir, doc.source.replace(/^@site\//, ''));
    const markdownPathOf = doc => `${doc.permalink.slice(baseUrl.length)}${doc.permalink.endsWith('/') ? 'index' : ''}.md`;
    const markdownUrlOf = doc => `${origin}${baseUrl}${markdownPathOf(doc)}`;
    const bySource = new Map(docs.map(doc => [sourceFile(doc), doc]));
    const byPermalink = new Map(docs.map(doc => [doc.permalink.replace(/\/$/, ''), doc]));

    const {sections, labels} = sidebarSections(version.sidebars, docs);

    const pages = new Map();
    for (const doc of docs) {
        const warnDoc = message => warn(`${doc.source}: ${message}`);
        const resolveUrl = linkResolver({
            file: sourceFile(doc),
            contentPath: version.contentPath,
            pageUrl: origin + doc.permalink,
            bySource,
            byPermalink,
            markdownUrlOf,
            warn: warnDoc,
        });
        const title = doc.title || labels.get(doc.id) || doc.id;
        const converted = mdxToMarkdown(await readFile(sourceFile(doc), 'utf8'), {resolveUrl, warn: warnDoc});
        const markdown = converted.markdown.startsWith('# ') ? converted.markdown : `# ${title}\n\n${converted.markdown}`;

        pages.set(doc.id, {
            title,
            // Without a front matter description, Docusaurus uses the first line of text, often a heading:
            // the section titles describe the page better.
            description: doc.frontMatter.description ?? (converted.sections.join(', ') || converted.firstParagraph),
            markdownUrl: markdownUrlOf(doc),
            markdownPath: markdownPathOf(doc),
            markdown,
        });
    }

    const resolvedSections = sections.map(section => ({title: section.title, pages: section.ids.map(id => pages.get(id))}));

    return {
        title: siteConfig.title,
        tagline: siteConfig.tagline,
        url: siteUrl,
        version: version.label,
        sections: resolvedSections,
        pages: resolvedSections.flatMap(section => section.pages),
    };
}

/**
 * Turns the sidebars into sections: one per top-level category, or per top-level doc.
 * Docs that no sidebar lists end up in a last "Other pages" section.
 */
function sidebarSections(sidebars, docs) {
    const sections = [];
    const labels = new Map();
    const published = new Set(docs.map(doc => doc.id));
    const seen = new Set();

    const collect = items => items.flatMap(item => {
        if (item.type === 'category') {
            const linked = item.link?.type === 'doc' ? [item.link.id] : [];
            return [...linked, ...collect(item.items)];
        }
        if (item.type === 'doc' || item.type === 'ref') {
            if (item.label) {
                labels.set(item.id, cleanLabel(item.label));
            }
            return [item.id];
        }
        return [];
    });
    const unseen = ids => ids.filter(id => published.has(id) && !seen.has(id) && seen.add(id));

    for (const items of Object.values(sidebars)) {
        for (const item of items) {
            const ids = unseen(collect([item]));
            if (ids.length) {
                sections.push({title: item.type === 'category' ? cleanLabel(item.label) : labels.get(ids[0]) ?? '', ids});
            }
        }
    }

    const others = unseen(docs.map(doc => doc.id));
    if (others.length) {
        sections.push({title: 'Other pages', ids: others});
    }

    // A section made of a single doc without a sidebar label is named after the doc.
    const titleOf = id => docs.find(doc => doc.id === id).title;
    sections.forEach(section => section.title ||= titleOf(section.ids[0]));

    return {sections, labels};
}

// Sidebar labels start with an emoji, e.g. "🏁 Getting Started".
function cleanLabel(label) {
    return label.replace(/^[^\p{L}\p{N}]+/u, '').trim();
}

/**
 * Makes link and image URLs absolute. Links to other docs point to their Markdown copy.
 * Markdown file links resolve like Docusaurus does: against the file, then the docs root.
 */
function linkResolver({file, contentPath, pageUrl, bySource, byPermalink, markdownUrlOf, warn}) {
    return url => {
        if (url === '' || url.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(url)) {
            return url;
        }
        if (url.startsWith('//')) {
            return `https:${url}`;
        }

        const [target, hash] = url.split(/(?=#)/);
        if (/\.mdx?$/.test(target)) {
            for (const base of [path.dirname(file), contentPath]) {
                const linked = bySource.get(path.resolve(base, decodeURI(target)));
                if (linked) {
                    return markdownUrlOf(linked) + (hash ?? '');
                }
            }
            warn(`could not resolve the link ${url}`);
        }

        const absolute = new URL(url, pageUrl);
        const linked = byPermalink.get(absolute.pathname.replace(/\/$/, ''));

        return linked ? markdownUrlOf(linked) + absolute.hash : absolute.href;
    };
}
