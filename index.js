#!/usr/bin/env node

const { Command } = require('commander');
const inquirer = require('inquirer');
const Configstore = require('configstore');
const chalk = require('chalk');
const path = require('path');
const fs = require('fs');
const { deploy } = require('./src/deploy');
const { init } = require('./src/init');
const { dev } = require('./src/dev');

const config = require('./src/libs/config-store');

// Initialize configstore with your app's unique name
// const config = new Configstore('jeraya');
const program = new Command();

program
  .name('jeraya')
  .description('CLI for interacting with Jeraya API')
  .version('1.0.0');

/**
 * Helper function to check and return the auth token
 */
function getAuthToken() {
  const token = config.get('token');
  if (!token) {
    console.error('❌ Error: No token found. Please restart the CLI to enter your token.');
    process.exit(1);
  }
  return token;
}

// Auto-prompt for token if not already saved
// (async () => {
//   if (!config.has('token')) {
//     const { token } = await inquirer.prompt([
//       {
//         type: 'password',
//         name: 'token',
//         message: 'Enter your API Token:',
//         validate: (input) => (input.length > 0 ? true : 'Token cannot be empty.'),
//       },
//     ]);
//     config.set('token', token);
//     console.log('✅ Token saved!');
//   }
// })();

// ==========================================
// 1. LOGIN COMMAND
// ==========================================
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

// ==========================================
// 2. INIT COMMAND
// ==========================================
program
  .command('init')
  .description('Scaffold a new mini-app or workflow template')
  .action(init);

// ==========================================
// 3. DEPLOY COMMAND
// ==========================================
program
  .command('deploy')
  .description('Deploy the local mini-app or workflow to the platform')
  .action(deploy);


program
  .command('dev')
  .description('Run the local mini-app or workflow in development mode')
  .action(dev);

program.parse(process.argv);