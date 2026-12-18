# Nutgram Documentation

This website is built using [Docusaurus 3](https://docusaurus.io/), a modern static website generator.

### Requirements

Node.js 22 or later.

### Installation

```
$ npm install
```

### Local Development

```
$ npm start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

### Build

```
$ npm run build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service. To preview it at http://localhost:3000:

```
$ npm run serve
```

### Deployment

Each push to `master` builds the site, runs `npm test` and publishes it to GitHub Pages at [nutgram.dev](https://nutgram.dev) (see `.github/workflows/deploy.yml`).

### AI agents

The build also publishes the documentation for AI agents (see [docs/configuration/ai.md](docs/configuration/ai.md)), with the local plugin in `plugins/agents`:

- a Markdown copy of every page of the current version, `llms.txt` and `llms-full.txt`;
- the agent skills of the `skills` folder, at `/.well-known/agent-skills/` (the best practices are `skills/nutgram/references/best-practices.md`).

The development server does not generate them. After a build, check them with:

```
$ npm test
```

The test checks the Markdown pages, the skills index, and the links of `llms.txt` and of the skills.
When you add a custom component to the docs, render it as Markdown in `plugins/agents/markdown.mjs`: the build warns about the components it does not know.
