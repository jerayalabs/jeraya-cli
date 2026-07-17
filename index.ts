#!/usr/bin/env node

import dotenv from 'dotenv';
dotenv.config();

import { Command } from 'commander';
import inquirer from 'inquirer';
import chalk from 'chalk';
import config from './src/libs/config-store';
import { deploy } from './src/deploy';
import { init } from './src/init';
import { dev } from './src/dev';
import { test } from './src/test';
import { createFunctionsCommand } from './src/functions/cli';

process.on('unhandledRejection', (err: Error) => {
  console.error(chalk.red('Unhandled error:'), err);
  process.exit(1);
});

const program = new Command();

program
  .name('jeraya')
  .description('CLI for scaffolding, developing, and deploying Jeraya mini-apps and workflows')
  .version('1.0.0');

program
  .command('login')
  .description('Authenticate with your platform API token and Base ID')
  .action(async () => {
    console.log(chalk.blue('\n--- Platform Authentication ---'));

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'apiKey',
        message: 'Enter your API Token:',
        validate: (input: string) => input.trim() !== '' || 'API Token cannot be empty.',
      },
      {
        type: 'input',
        name: 'baseId',
        message: 'Enter your Base ID:',
        validate: (input: string) => input.trim() !== '' || 'Base ID cannot be empty.',
      },
    ]);

    config.set('apiKey', answers.apiKey);
    config.set('baseId', answers.baseId);

    console.log(chalk.green('\n✔ Successfully authenticated and saved configuration!'));
  });

program
  .command('init')
  .description('Scaffold a new mini-app or workflow project from a template')
  .action(init);

program
  .command('test')
  .description('Scaffold a new mini-app or workflow project from a template')
  .action(test);

program
  .command('deploy')
  .description('Deploy the local project to the Jeraya platform')
  .action(deploy);

program
  .command('dev')
  .description('Run the local project in development mode')
  .action(dev);

program.addCommand(createFunctionsCommand());

program.parse(process.argv);
