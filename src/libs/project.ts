import path from 'path';
import fs from 'fs';
import chalk from 'chalk';


export const loadProjectMeta = () => {
  const configPath = path.join(process.cwd(), '.jeraya-config.json');
  
  if (!fs.existsSync(configPath)) {
    console.log(
      chalk.red('✖ Error: No .jeraya-config.json found.'),
    );
    console.log(chalk.gray('  Make sure you are inside a Jeraya project folder.'));
    return;
  }

  const projectMeta: any = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  if (!projectMeta.appId) {
    console.log(
      chalk.red('✖ Error: Project config is missing "appId".'),
    );
    console.log(chalk.gray('  Please re-run `jeraya init` or check your .jeraya-config.json.'));
    return;
  }


  return projectMeta;
}
