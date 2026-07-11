#!/usr/bin/env node

require('dotenv').config();

const { Command } = require('commander');
const inquirer = require('inquirer');
const chalk = require('chalk');
const config = require('./src/libs/config-store');
const { deploy } = require('./src/deploy');
const { init } = require('./src/init');
const { dev } = require('./src/dev');

process.on('unhandledRejection', (err) => {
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
        validate: input => input.trim() !== '' || 'API Token cannot be empty.'
      },
      {
        type: 'input',
        name: 'baseId',
        message: 'Enter your Base ID:',
        validate: input => input.trim() !== '' || 'Base ID cannot be empty.'
      }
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
  .command('deploy')
  .description('Deploy the local project to the Jeraya platform')
  .action(deploy);

program
  .command('dev')
  .description('Run the local project in development mode')
  .action(dev);

program.parse(process.argv);
