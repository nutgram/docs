import {createHash} from 'node:crypto';
import {copyFile, mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import {create as createTar} from 'tar';

// Agent Skills Discovery RFC: https://github.com/cloudflare/agent-skills-discovery-rfc
const DISCOVERY_SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json';
const DISCOVERY_PATH = '.well-known/agent-skills';
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Reads every skill folder (a SKILL.md plus optional files) and validates it against the Agent Skills spec.
 *
 * @returns {Promise<{name: string, description: string, dir: string, files: string[], content: (file: string) => Promise<string>}[]>}
 */
export async function loadSkills(skillsDir) {
    const entries = await readdir(skillsDir, {withFileTypes: true});
    const skills = [];

    for (const entry of entries.filter(entry => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
        const dir = path.join(skillsDir, entry.name);
        const {data} = matter(await readFile(path.join(dir, 'SKILL.md'), 'utf8'));

        if (data.name !== entry.name || !NAME.test(data.name) || data.name.length > 64) {
            throw new Error(`${dir}/SKILL.md: "name" must match the folder name and use 1-64 lowercase letters, digits and single hyphens.`);
        }
        if (typeof data.description !== 'string' || data.description.trim() === '' || data.description.length > 1024) {
            throw new Error(`${dir}/SKILL.md: "description" is required and must be at most 1024 characters.`);
        }

        const files = (await listFiles(dir)).sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)));
        skills.push({
            name: data.name,
            description: data.description.trim(),
            dir,
            files,
            content: file => readFile(path.join(dir, file), 'utf8'),
        });
    }

    return skills;
}

/**
 * Publishes the skills for discovery: a skill with only a SKILL.md is served as is,
 * a skill with more files as a .tar.gz archive. Every file is also served unpacked.
 */
export async function writeAgentSkills({skills, outDir}) {
    const root = path.join(outDir, DISCOVERY_PATH);
    const index = {$schema: DISCOVERY_SCHEMA, skills: []};

    for (const skill of skills) {
        for (const file of skill.files) {
            await mkdir(path.dirname(path.join(root, skill.name, file)), {recursive: true});
            await copyFile(path.join(skill.dir, file), path.join(root, skill.name, file));
        }

        const archived = skill.files.length > 1;
        const artifact = archived ? `${skill.name}.tar.gz` : `${skill.name}/SKILL.md`;

        if (archived) {
            // Files sit at the archive root; fixed metadata keeps the digest stable between builds.
            await createTar({gzip: true, portable: true, mtime: new Date(0), cwd: skill.dir, file: path.join(root, artifact)}, skill.files);
        }

        index.skills.push({
            name: skill.name,
            type: archived ? 'archive' : 'skill-md',
            description: skill.description,
            url: `/${DISCOVERY_PATH}/${artifact}`,
            digest: `sha256:${createHash('sha256').update(await readFile(path.join(root, artifact))).digest('hex')}`,
        });
    }

    await writeFile(path.join(root, 'index.json'), JSON.stringify(index, null, 2) + '\n');

    return index;
}

/**
 * The URL of a skill file served unpacked.
 */
export function skillFileUrl(siteUrl, skill, file) {
    return `${siteUrl}/${DISCOVERY_PATH}/${skill.name}/${file}`;
}

async function listFiles(dir, prefix = '') {
    const entries = await readdir(path.join(dir, prefix), {withFileTypes: true});
    const files = [];

    for (const entry of entries.filter(entry => !entry.name.startsWith('.'))) {
        const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
        files.push(...(entry.isDirectory() ? await listFiles(dir, relative) : [relative]));
    }

    return files;
}
