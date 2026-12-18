// Checks what the agents plugin publishes in build/ (run `npm run build` first).

import {before, describe, test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {list as listArchive} from 'tar';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const build = path.join(root, 'build');
const siteUrl = 'https://nutgram.dev';
const LEFTOVER_MDX = /^import |<\/?(Tabs|TabItem|Handler|Declaration|div)\b|^:::/m;

// Maps a published URL (absolute, or path-absolute) to its file in build/.
const builtFile = url => path.join(build, decodeURI(new URL(url, siteUrl).pathname));
const read = url => readFileSync(builtFile(url), 'utf8');
const nutgramUrls = text => [...text.matchAll(/https:\/\/nutgram\.dev\/[^\s)`'"]+/g)].map(match => match[0].replace(/[.,:;]$/, ''));

before(() => {
    assert.ok(existsSync(path.join(build, 'llms.txt')), 'build/llms.txt is missing: run `npm run build` first.');
});

describe('Markdown pages', () => {
    test('every page listed in llms.txt is plain Markdown with absolute links', () => {
        const pages = nutgramUrls(read('/llms.txt')).filter(url => url.startsWith(`${siteUrl}/docs/`));
        assert.ok(pages.includes(`${siteUrl}/docs/usage/handlers.md`) && pages.includes(`${siteUrl}/docs/configuration/ai.md`));

        for (const url of pages) {
            const markdown = read(url);
            assert.match(markdown, /^# \S/, `${url} starts with a title`);
            assert.doesNotMatch(markdown, LEFTOVER_MDX, `${url} has no MDX left`);
            assert.doesNotMatch(markdown, /\]\((?!https?:|mailto:|#)/, `${url} has only absolute links`);
        }
    });

    test('renders the documentation components', () => {
        const handlers = read('/docs/usage/handlers.md');
        assert.ok(handlers.includes('- `onCommand(string $command, $callable, UpdateType $target = UpdateType::MESSAGE)` (specific): Handles text messages that begin with `/`.'));
        assert.ok(handlers.includes('**Text**'), 'tab labels are kept');

        const helpers = read('/docs/usage/helpers.md');
        assert.ok(helpers.includes('- `userId(): ?int` — The current `from.id` if available, `null` otherwise.'));
    });
});

describe('agent skills discovery', () => {
    const index = () => JSON.parse(read('/.well-known/agent-skills/index.json'));

    test('lists every skill folder', () => {
        const folders = readdirSync(path.join(root, 'skills'), {withFileTypes: true}).filter(entry => entry.isDirectory()).map(entry => entry.name);
        assert.equal(index().$schema, 'https://schemas.agentskills.io/discovery/0.2.0/schema.json');
        assert.deepEqual(index().skills.map(skill => skill.name).sort(), folders.sort());
    });

    test('serves each skill with a matching digest', async () => {
        for (const skill of index().skills) {
            assert.match(skill.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
            assert.ok(skill.description.length > 0 && skill.description.length <= 1024);

            const bytes = readFileSync(builtFile(skill.url));
            assert.equal(skill.digest, `sha256:${createHash('sha256').update(bytes).digest('hex')}`, `${skill.name} digest`);

            if (skill.type === 'archive') {
                const entries = [];
                await listArchive({file: builtFile(skill.url), onEntry: entry => entries.push(entry.path)});
                assert.ok(entries.includes('SKILL.md'), `${skill.name} archive has SKILL.md at its root`);
                assert.ok(entries.every(entry => !entry.startsWith('/') && !entry.split('/').includes('..')));
            } else {
                assert.equal(skill.type, 'skill-md');
            }
        }
    });
});

describe('links', () => {
    test('llms.txt links to published files', () => {
        const urls = nutgramUrls(read('/llms.txt'));
        assert.ok(urls.length > 30);
        urls.forEach(url => assert.ok(existsSync(builtFile(url)), `${url} is published`));
    });

    test('the skills link to published pages', () => {
        const files = readdirSync(path.join(root, 'skills'), {recursive: true}).filter(file => file.endsWith('.md'));
        for (const file of files) {
            const urls = nutgramUrls(readFileSync(path.join(root, 'skills', file), 'utf8')).filter(url => url.endsWith('.md'));
            urls.forEach(url => assert.ok(existsSync(builtFile(url)), `skills/${file} links to ${url}, which is not published`));
        }
    });
});
