const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const chalk = require('chalk');
const inquirer = require('inquirer');
const api = require('./api');

async function init() {
  console.log(chalk.blue('\n--- Create a New Project ---'));

  const answers = await inquirer.prompt([
    {
      type: 'list',
      name: 'projectType',
      message: 'What would you like to create?',
      choices: ['mini-app', 'workflow']
    },
    {
      type: 'input',
      name: 'projectName',
      message: 'What is the name of your project?',
      default: 'my-new-project',
      validate: input => /^[a-zA-Z0-9-_]+$/.test(input) || 'Name must contain only letters, numbers, dashes, or underscores.'
    },
    // {
    //   type: 'input',
    //   name: 'distFolder',
    //   message: 'What is the dist folder name?',
    //   default: 'dist',
    //   validate: input => /^[a-zA-Z0-9-_]+$/.test(input) || 'Folder name must contain only letters, numbers, dashes, or underscores.'
    // }
  ]);

  try {
    const { error, app } = await api.post('create', {
      name: answers.projectName,
      type: answers.projectType
    });

    const { id, slug, name } = app;

    const projectDir = path.join(process.cwd(), slug);
    if (fs.existsSync(projectDir)) {
      console.log(chalk.red(`\n✖ Error: Directory "${answers.projectName}" already exists.`));
      return;
    }

    fs.mkdirSync(projectDir);

    const repoUrl = 'https://github.com/jerayalabs/jeraya-app-starter';
    try {
      execSync(`git clone ${repoUrl} "${projectDir}"`, { stdio: 'inherit' });
    } catch {
      console.log(chalk.red(`\n✖ Failed to clone template repository.`));
      return;
    }

    const projectConfig = {
      appId: id,
      name: name,
      slug: slug,
      type: 'app',
      distFolder: 'dist',
      version: '1.0.0'
    };
    fs.writeFileSync(path.join(projectDir, '.jeraya-config.json'), JSON.stringify(projectConfig, null, 2));

    console.log(chalk.green(`\n✔ Generated ${answers.projectType} template in ./${answers.projectName}`));
    console.log(`\nTo get started:\n  cd ${answers.projectName}\n  jeraya deploy`);
  }
  catch (err) {

  }

}

module.exports = { init };
