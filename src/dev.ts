import path from 'path';
import fs from 'fs';
import chalk from 'chalk';
import config from './libs/config-store';

interface ProjectMeta {
  distFolder?: string;
}

interface JerayaConfigModule {
  default: {
    build: () => Promise<unknown>;
  };
}

async function dev(): Promise<void> {
  console.log(chalk.blue('\n--- Starting Jeraya Dev Server ---'));

  const configPath = path.join(process.cwd(), '.jeraya-config.json');

  if (!fs.existsSync(configPath)) {
    console.log(
      chalk.red('✖ Error: No .jeraya-config.json found.'),
    );
    console.log(chalk.gray('  Make sure you are inside a Jeraya project folder.'));
    return;
  }

  const projectMeta: ProjectMeta = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  const distFolder = projectMeta.distFolder || 'dist';
  const distPath = path.join(process.cwd(), distFolder);

  if (!fs.existsSync(distPath)) {
    console.log(
      chalk.red(`✖ Error: "${distFolder}" folder does not exist.`),
    );
    console.log(chalk.gray('  Run your build step first (e.g. `npm run build`).'));
    return;
  }

  const apiKey = config.get('apiKey') as string | undefined;
  const baseId = config.get('baseId') as string | undefined;

  if (!apiKey || !baseId) {
    console.log(
      chalk.red('✖ Error: Missing authentication.'),
    );
    console.log(chalk.gray('  Please run `jeraya login` first.'));
    return;
  }

  process.env.JERAYA_API_KEY = apiKey;
  process.env.JERAYA_BASE_ID = baseId;

  const jerayaConfigPath = path.join(process.cwd(), 'src/jeraya.config.ts');

  if (!fs.existsSync(jerayaConfigPath)) {
    console.log(
      chalk.red(`✖ Error: Config not found at "src/jeraya.config.ts".`),
    );
    return;
  }

  try {
    require('tsx');

    const JerayaConfig: JerayaConfigModule['default'] = require(jerayaConfigPath).default;

    if (typeof JerayaConfig?.build !== 'function') {
      console.log(
        chalk.red('✖ Error: The config file must export a default object with a `build()` method.'),
      );
      return;
    }

    await JerayaConfig.build();

    console.log(chalk.green('\n✔ Dev server started successfully!'));
  } catch (err: unknown) {
    const error = err as { message?: string };
    console.log(
      chalk.red(`\n✖ Failed to start dev server: ${error.message}`),
    );
  }
}

export { dev };
