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
      validate: input => /^[a-zA-Z0-9-_]+$/.test(input) || 'Name must contain only letters, numbers, dashes, or underscores.',
    },
  ]);

  const projectDir = path.join(process.cwd(), answers.projectName);

  if (fs.existsSync(projectDir)) {
    console.log(chalk.red(`\n✖ Error: Directory "${answers.projectName}" already exists.`));
    return;
  }

  try {
    const { error, app } = await api.post('create', {
      name: answers.projectName,
      type: answers.projectType,
    });

    if (error) {
      console.log(chalk.red(`\n✖ Failed to create project on platform: ${error}`));
      return;
    }

    const { id, slug, name } = app;

    fs.mkdirSync(projectDir, { recursive: true });

    const repoUrl = 'https://github.com/jerayalabs/jeraya-app-starter';
    console.log(chalk.gray('Cloning template repository...'));

    try {
      execSync(`git clone ${repoUrl} "${projectDir}"`, { stdio: 'inherit' });
    } catch {
      // Clean up created directory if clone fails
      fs.rmSync(projectDir, { recursive: true, force: true });
      console.log(chalk.red('\n✖ Failed to clone template repository.'));
      console.log(chalk.gray('  Check your internet connection and try again.'));
      return;
    }

    const projectConfig = {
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

    console.log(chalk.green(`\n✔ Generated ${answers.projectType} template in ./${answers.projectName}`));

    console.log(chalk.gray('\nNext steps:'));
    console.log(chalk.cyan(`  cd ${answers.projectName}`));
    console.log(chalk.cyan('  npm install'));
    console.log(chalk.cyan('  jeraya dev'));
    console.log(chalk.cyan('  jeraya deploy'));
  } catch (err) {
    const message = err.response?.data?.message || err.message;
    console.log(chalk.red(`\n✖ Failed to create project: ${message}`));
  }
}

module.exports = { init };
