import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import chalk from 'chalk';
import inquirer from 'inquirer';
import api from './api';
import open from 'open';
import jeraya from './libs/jeraya-app'

import configStore = require('./libs/config-store');

interface Answers {
  projectType: string;
  projectName: string;
}

interface CreateResponse {
  error?: string;
  app?: {
    id: string;
    slug: string;
    name: string;
  };
}

interface ProjectConfig {
  appId: string;
  name: string;
  slug: string;
  type: string;
  distFolder: string;
  version: string;
}

async function init(): Promise<void> {
  console.log(chalk.blue('\n--- Create a New Project ---'));

  const answers = await inquirer.prompt<Answers>([
    {
      type: 'list',
      name: 'projectType',
      message: 'What would you like to create?',
      choices: [
        { name: 'Mini App', value: 'mini-app' },
        { name: 'Workflow', value: 'workflow' },
      ],
    },
    {
      type: 'input',
      name: 'projectName',
      message: 'What is the name of your project?',
      default: 'my-new-project',
      validate: (input: string) => /^[a-zA-Z0-9-_]+$/.test(input) || 'Name must contain only letters, numbers, dashes, or underscores.',
    },
  ]);

  const projectDir = path.join(process.cwd(), answers.projectName);

  if (fs.existsSync(projectDir)) {
    console.log(chalk.red(`\n✖ Error: Directory "${answers.projectName}" already exists.`));
    return;
  }

  try {
    const { error, app } = await api.post<CreateResponse>('create', {
      name: answers.projectName,
      type: answers.projectType,
    });

    if (error) {
      console.log(chalk.red(`\n✖ Failed to create project on platform: ${error}`));
      return;
    }

    if (!app) {
      console.log(chalk.red('\n✖ Failed to create project: no app returned from platform.'));
      return;
    }

    const { id, slug, name } = app;

    fs.mkdirSync(projectDir, { recursive: true });

    const repoUrl = 'https://github.com/jerayalabs/jeraya-app-starter';
    console.log(chalk.gray('Cloning template repository...'));

    try {
      execSync(`git clone ${repoUrl} "${projectDir}"`, { stdio: 'inherit' });
    } catch {
      fs.rmSync(projectDir, { recursive: true, force: true });
      console.log(chalk.red('\n✖ Failed to clone template repository.'));
      console.log(chalk.gray('  Check your internet connection and try again.'));
      return;
    }

    const projectConfig: ProjectConfig = {
      appId: id,
      name: name,
      slug: slug,
      type: 'app',
      distFolder: 'dist',
      version: '1.0.0',
    };

    fs.writeFileSync(
      path.join(projectDir, '.jeraya-config.json'),
      JSON.stringify(projectConfig, null, 2),
    );

    try {
      // 1. Change process directory to the new project folder (Simulates `cd`)
      process.chdir(projectDir);

      // 2. Run npm install
      console.log(chalk.gray('\nInstalling dependencies...'));
      execSync('npm install', { stdio: 'inherit' });

      // 3. Run jeraya dev
      console.log(chalk.green('\nStarting development server...'));
      execSync('npm run dev', { stdio: 'inherit' }); 
      // Note: Used 'npx jeraya dev' assuming it's available locally/globally, 
      // change back to 'jeraya dev' if it's strictly a global system binary.

    } catch (cmdErr) {
      console.log(chalk.red('\n✖ An error occurred during automatic setup steps.'));
      console.log(chalk.gray('You can try running them manually:'));
      console.log(chalk.cyan(`  cd ${answers.projectName}`));
      console.log(chalk.cyan('  npm install'));
      console.log(chalk.cyan('  jeraya dev'));
    }

    // const appUrl = process.env.JERAYA_WEBAPP_URL + `/#/lunch-app/${id}`;
    const appUrl = `http://localhost:3000/#/lunch-app/${id}`;
    console.log('appUr', appUrl)
    await open(appUrl);

    console.log(chalk.green(`\n✔ Generated ${answers.projectType} template in ./${answers.projectName}`));

    console.log(chalk.gray('\nNext steps:'));
    console.log(chalk.cyan(`  cd ${answers.projectName}`));
    console.log(chalk.cyan('  npm install'));
    console.log(chalk.cyan('  jeraya dev'));
    console.log(chalk.cyan('  jeraya deploy'));

  } catch (err: unknown) {
    const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
    const message = axiosErr.response?.data?.message || axiosErr.message;
    console.log(chalk.red(`\n✖ Failed to create project: ${message}`));
  }
}

export { init };
