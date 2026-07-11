# Jeraya CLI

CLI for scaffolding, developing, and deploying Jeraya mini-apps and workflows.

## Installation

```bash
npm install -g jeraya
```

## Prerequisites

- Node.js >= 18.0.0
- A Jeraya platform account with an API token and Base ID

## Commands

| Command | Description |
|---------|-------------|
| `jeraya login` | Authenticate with your API token and Base ID |
| `jeraya init` | Scaffold a new mini-app or workflow from a template |
| `jeraya dev` | Run a local project in development mode |
| `jeraya deploy` | Deploy a local project to the Jeraya platform |

### `jeraya login`

Prompts for your Jeraya platform API token and Base ID, then stores them securely on disk.

### `jeraya init`

Scaffolds a new project. Prompts for project type (mini-app or workflow) and project name. Creates the project directory, clones the starter template, and writes a `.jeraya-config.json`.

### `jeraya dev`

Starts the development server for a local project. Reads `.jeraya-config.json` for project metadata and `src/jeraya.config.ts` for dev configuration. Requires authentication via `jeraya login`.

### `jeraya deploy`

Uploads the project's build output (from the `dist/` folder by default) to the Jeraya platform. Reads `.jeraya-config.json` for deployment metadata. Requires authentication via `jeraya login`.


## API

The CLI communicates with the Jeraya platform API. The base URL can be overridden via the `JERAYA_API_URL` environment variable. All authenticated requests include the API token as a `Bearer` token in the `Authorization` header.

## License

MIT
