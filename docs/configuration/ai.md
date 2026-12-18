# AI agents

The Nutgram documentation is also published for AI coding agents, such as Claude Code, Cursor, Codex or GitHub Copilot:

- **agent skills**, instructions that the agent loads when it works on a Nutgram bot;
- **llms.txt**, and a Markdown version of every page.

They are generated from these docs every time the site is published, so they always match the 5.x documentation.

## Agent skills

A skill is a set of instructions that the agent loads when a task matches its description. Install the Nutgram skills in
your project with the [skills](https://github.com/vercel-labs/skills) CLI (Node.js 22 or later), which asks which skills
to install and for which agents:

```bash
npx skills add nutgram.dev
```

| Skill             | Use                                                                                                                                        |
| :---------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| `nutgram`         | Building and changing bots: handlers, middleware, conversations, keyboards, webhooks, Laravel and Symfony. It includes the best practices. |
| `nutgram-testing` | Writing tests with the fake bot                                                                                                            |
| `nutgram-upgrade` | Upgrading a project from Nutgram 4.x to 5.x                                                                                                |

The skills are listed at <https://nutgram.dev/.well-known/agent-skills/index.json>, following the
[Agent Skills Discovery](https://github.com/cloudflare/agent-skills-discovery-rfc) proposal. Their sources are in the
[`skills` folder](https://github.com/nutgram/docs/tree/master/skills) of the documentation repository.

## llms.txt

- <https://nutgram.dev/llms.txt> lists every page, with a link to its Markdown version.
- <https://nutgram.dev/llms-full.txt> contains every page in a single file.
- Every page has a Markdown version: add `.md` to its URL, for example <https://nutgram.dev/docs/usage/handlers.md>.
