import {unified} from 'unified';
import remarkParse from 'remark-parse';
import remarkFrontmatter from 'remark-frontmatter';
import remarkMdx from 'remark-mdx';
import remarkGfm from 'remark-gfm';
import remarkDirective from 'remark-directive';
import remarkStringify from 'remark-stringify';

const ADMONITIONS = {
    note: 'Note',
    tip: 'Tip',
    info: 'Info',
    warning: 'Warning',
    danger: 'Danger',
    caution: 'Caution',
};

const PHRASING = new Set([
    'text', 'emphasis', 'strong', 'delete', 'inlineCode', 'break', 'link', 'linkReference',
    'image', 'imageReference', 'footnoteReference',
]);

// Components rendered as a list when two or more of them are adjacent.
const LIST_COMPONENTS = new Set(['Handler', 'Declaration']);

const parser = unified()
    .use(remarkParse)
    .use(remarkFrontmatter)
    .use(remarkMdx)
    .use(remarkGfm)
    .use(remarkDirective);

// A separate processor without the MDX extension, so text is escaped for plain Markdown.
const serializer = unified()
    .use(remarkStringify, {bullet: '-', emphasis: '_', fences: true, listItemIndent: 'one', rule: '-'})
    .use(remarkGfm);

/**
 * Converts a Docusaurus MDX document to plain Markdown: drops front matter and imports,
 * renders the site's JSX components and admonitions as Markdown, and makes every link absolute.
 *
 * @param {string} source MDX source
 * @param {object} options
 * @param {(url: string) => string} options.resolveUrl maps a link or image URL to an absolute one
 * @param {(message: string) => void} options.warn called for JSX the converter does not know
 * @returns {{markdown: string, sections: string[], firstParagraph: string}}
 *   sections: the text of the level 2 headings; firstParagraph: the text of the first top-level paragraph with text
 */
export function mdxToMarkdown(source, {resolveUrl, warn}) {
    const tree = parser.parse(source);
    const context = {resolveUrl, warn};
    tree.children = rewriteChildren(tree.children, context, 'flow');

    return {
        markdown: serializer.stringify(tree).trim() + '\n',
        sections: tree.children.filter(node => node.type === 'heading' && node.depth === 2).map(plainText),
        firstParagraph: tree.children.filter(node => node.type === 'paragraph').map(plainText).find(text => text !== '') ?? '',
    };
}

// Text content without images and markup.
function plainText(node) {
    if (node.type === 'text' || node.type === 'inlineCode') {
        return node.value;
    }
    return (node.children ?? []).map(plainText).join('').replace(/\s+/g, ' ').trim();
}

function rewriteChildren(children, context, kind) {
    const result = [];
    let run = [];

    const flushRun = () => {
        if (run.length > 1) {
            result.push({
                type: 'list',
                ordered: false,
                spread: false,
                children: run.map(node => ({type: 'listItem', spread: false, children: rewrite(node, context)})),
            });
        } else {
            run.forEach(node => result.push(...rewrite(node, context)));
        }
        run = [];
    };

    for (const child of children) {
        if (child.type === 'mdxJsxFlowElement' && LIST_COMPONENTS.has(child.name)) {
            run.push(child);
            continue;
        }
        flushRun();
        result.push(...rewrite(child, context));
    }
    flushRun();

    return kind === 'flow' ? wrapPhrasing(result) : result;
}

// Flow containers may end up holding inline nodes once JSX wrappers are removed.
function wrapPhrasing(nodes) {
    const result = [];
    let inline = [];
    const flush = () => {
        if (inline.some(node => node.type !== 'text' || node.value.trim() !== '')) {
            result.push({type: 'paragraph', children: inline});
        }
        inline = [];
    };

    for (const node of nodes) {
        if (PHRASING.has(node.type)) {
            inline.push(node);
        } else {
            flush();
            result.push(node);
        }
    }
    flush();

    return result;
}

function rewrite(node, context) {
    switch (node.type) {
        case 'yaml':
        case 'toml':
        case 'mdxjsEsm':
            return [];
        case 'mdxFlowExpression':
        case 'mdxTextExpression':
            if (!/^\s*\/\*[\s\S]*\*\/\s*$/.test(node.value)) {
                context.warn(`dropped the MDX expression {${node.value}}`);
            }
            return [];
        case 'containerDirective':
            return admonition(node, context);
        case 'leafDirective':
            return [{type: 'paragraph', children: [{type: 'text', value: `::${node.name}`}]}];
        case 'textDirective':
            return [{type: 'text', value: `:${node.name}`}, ...rewriteChildren(node.children, context, 'phrasing')];
        case 'mdxJsxFlowElement':
        case 'mdxJsxTextElement':
            return jsx(node, context);
        case 'paragraph':
            if (isElementRows(node)) {
                return [{
                    type: 'list',
                    ordered: false,
                    spread: false,
                    children: node.children
                        .filter(child => child.type === 'mdxJsxTextElement')
                        .map(child => ({type: 'listItem', spread: false, children: [{type: 'paragraph', children: rewrite(child, context)}]})),
                }];
            }
            node.children = normalizeBreaks(rewriteChildren(node.children, context, 'phrasing'));
            return node.children.length ? [node] : [];
        case 'link':
        case 'image':
        case 'definition':
            node.url = context.resolveUrl(node.url);
            break;
    }

    if (node.children) {
        node.children = rewriteChildren(node.children, context, isFlowContainer(node) ? 'flow' : 'phrasing');
    }

    return [node];
}

// A paragraph made only of JSX elements, one per line (e.g. a column of <Declaration> or <div> links).
function isElementRows(paragraph) {
    const elements = paragraph.children.filter(child => child.type === 'mdxJsxTextElement');
    const separators = paragraph.children.filter(child => child.type !== 'mdxJsxTextElement');

    return elements.length > 1
        && separators.length === elements.length - 1
        && separators.every(child => child.type === 'text' && child.value.trim() === '' && child.value.includes('\n'));
}

// A break already ends the line: drop the source newline after it, and breaks that end the paragraph.
function normalizeBreaks(nodes) {
    const result = [];
    for (const node of nodes) {
        if (node.type === 'text' && result.at(-1)?.type === 'break') {
            node.value = node.value.replace(/^\s+/, '');
            if (node.value === '') {
                continue;
            }
        }
        result.push(node);
    }
    while (result.length && (result.at(-1).type === 'break' || (result.at(-1).type === 'text' && result.at(-1).value.trim() === ''))) {
        result.pop();
    }
    return result;
}

function isFlowContainer(node) {
    return ['root', 'blockquote', 'listItem', 'footnoteDefinition'].includes(node.type);
}

function admonition(node, context) {
    const title = ADMONITIONS[node.name];
    let children = node.children;
    let label = null;

    if (children[0]?.data?.directiveLabel) {
        label = children[0].children;
        children = children.slice(1);
    }

    children = rewriteChildren(children, context, 'flow');

    if (!title) {
        context.warn(`rendered the unknown directive :::${node.name} as plain content`);
        return children;
    }

    const heading = [{type: 'strong', children: label ? rewriteChildren(label, context, 'phrasing') : [{type: 'text', value: title}]}];

    if (children[0]?.type === 'paragraph') {
        children[0].children = [...heading, {type: 'text', value: ': '}, ...children[0].children];
    } else {
        children.unshift({type: 'paragraph', children: heading});
    }

    return [{type: 'blockquote', children}];
}

function jsx(node, context) {
    const flow = node.type === 'mdxJsxFlowElement';
    const children = () => rewriteChildren(node.children, context, flow ? 'flow' : 'phrasing');

    switch (node.name) {
        case null: // <>fragment</>
        case 'Tabs':
        case 'div':
        case 'span':
        case 'p':
            return children();
        case 'TabItem': {
            const label = attribute(node, 'label') ?? attribute(node, 'value');
            return [{type: 'paragraph', children: [{type: 'strong', children: [{type: 'text', value: String(label)}]}]}, ...children()];
        }
        case 'Handler': {
            const description = phrasing(attribute(node, 'description') ?? '', context);
            const signature = [
                {type: 'inlineCode', value: attribute(node, 'signature')},
                {type: 'text', value: ` (${attribute(node, 'type')})${description.length ? ': ' : ''}`},
                ...description,
            ];
            return flow ? [{type: 'paragraph', children: signature}] : signature;
        }
        case 'Declaration': {
            const name = attribute(node, 'name');
            const signature = {type: 'inlineCode', value: `${name}${name.endsWith(')') ? '' : '()'}: ${attribute(node, 'type')}`};
            const content = children();

            if (!flow) {
                return [signature, {type: 'text', value: ' — '}, ...content];
            }
            if (content[0]?.type === 'paragraph') {
                content[0].children = [signature, {type: 'text', value: ' — '}, ...content[0].children];
                return content;
            }
            return [{type: 'paragraph', children: [signature]}, ...content];
        }
        case 'code':
            return codeify(children());
        case 'a':
            return [{type: 'link', url: context.resolveUrl(attribute(node, 'href') ?? ''), children: children()}];
        case 'b':
        case 'strong':
            return [{type: 'strong', children: children()}];
        case 'i':
        case 'em':
            return [{type: 'emphasis', children: children()}];
        case 'br':
            return flow ? [] : [{type: 'break'}];
        case 'img': {
            const image = {type: 'image', url: context.resolveUrl(attribute(node, 'src') ?? ''), alt: attribute(node, 'alt') ?? ''};
            return flow ? [{type: 'paragraph', children: [image]}] : [image];
        }
        default:
            context.warn(`rendered the unknown element <${node.name}> as its content`);
            return children();
    }
}

function attribute(node, name) {
    const found = node.attributes.find(attr => attr.type === 'mdxJsxAttribute' && attr.name === name);
    if (!found) {
        return undefined;
    }
    // Expression values such as description={<>...</>} are parsed again as MDX by phrasing().
    return typeof found.value === 'object' && found.value !== null ? {expression: found.value.value} : found.value;
}

// Parses an attribute value (plain text or a JSX expression) into inline Markdown nodes.
function phrasing(value, context) {
    const source = typeof value === 'object' ? value.expression : value;
    const tree = parser.parse(source);
    const nodes = rewriteChildren(tree.children, context, 'flow');

    return nodes.flatMap((node, index) => {
        const inline = node.type === 'paragraph' ? node.children : [];
        return index > 0 && inline.length ? [{type: 'text', value: ' '}, ...inline] : inline;
    });
}

// <code> around text or links: the text becomes inline code.
function codeify(nodes) {
    return nodes.map(node => {
        if (node.type === 'text') {
            return {type: 'inlineCode', value: node.value};
        }
        if (node.children) {
            return {...node, children: codeify(node.children)};
        }
        return node;
    });
}
