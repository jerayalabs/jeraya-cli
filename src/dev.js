const path = require('path');
const fs = require('fs');
const chalk = require('chalk');
const FormData = require('form-data');
const mime = require('mime-types');
const api = require('./api');

const config = require('./libs/config-store')

async function dev() {

  console.log(chalk.blue('\n--- Starting Jeraya Dev Server ---'));

  require('tsx');

  const configPath = path.join(process.cwd(), '.jeraya-config.json');

  if (!fs.existsSync(configPath)) {
    console.log(
      chalk.red(
        '✖ Error: No .jeraya-config.json found. Make sure you are inside your project folder.',
      ),
    );
    return;
  }

  const projectMeta = JSON.parse(
    fs.readFileSync(configPath, 'utf8'),
  );

  const distFolder = projectMeta.distFolder || 'dist';
  const distPath = path.join(process.cwd(), distFolder);

  if (!fs.existsSync(distPath)) {
    console.log(
      chalk.red(`✖ Error: "${distFolder}" folder does not exist.`),
    );
    return;
  }

  process.env.JERAYA_API_KEY = config.get('apiKey');
  process.env.JERAYA_BASE_ID = config.get('baseId');

  const jerayaConfigPath = path.join(process.cwd(), 'src/jeraya.config.ts');

  if (!fs.existsSync(jerayaConfigPath)) {
    console.log(
      chalk.red(`✖ Error: Compiled config not found at "${jerayaConfigPath}". Run your build step first.`),
    );
    return;
  }

  const JerayaConfig = require(jerayaConfigPath).default;

  const data = await JerayaConfig.build();

}

module.exports = { dev };