import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import inquirer from 'inquirer';
import jeraya from '../libs/jeraya-app';
import configStore from '../libs/config-store';

const jerayaAppWithToken = async () => {
  const baseId = configStore.get('baseId');
  const app = jeraya();;

  const savedToken = configStore.get('token');
  if (savedToken) {
    app.setToken(savedToken);
    return app;
  }

  const { token } = await app.auth.getTokenByApiKey(baseId);
  configStore.set('token', token);
  app.setToken(token);
  return app;
}

function findRouteFiles(dir: string, baseDir: string = dir): { path: string; content: string }[] {
  const files: { path: string; content: string }[] = [];

  if (!fs.existsSync(dir)) return files;

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      files.push(...findRouteFiles(fullPath, baseDir));
    } else if (entry.name === 'route.ts' || entry.name === 'route.js') {
      const relativePath = path.relative(baseDir, fullPath);
      const content = fs.readFileSync(fullPath, 'utf8');
      files.push({ path: relativePath, content });
    }
  }

  return files;
}

function createFunctionsCommand(): Command {
  const cmd = new Command('functions')
    .description('Manage serverless functions and file-based routes');

  // --- Single Function Commands ---

  cmd
    .command('deploy')
    .description('Deploy or update a serverless function')
    .option('-n, --name <name>', 'Function name (lowercase alphanumeric + hyphens)')
    .option('-f, --file <path>', 'Path to source code file')
    .option('-c, --code <code>', 'Source code string')
    .option('-l, --language <lang>', 'Language (typescript or javascript)', 'typescript')
    .option('-d, --description <desc>', 'Function description')
    .option('-t, --timeout <ms>', 'Execution timeout in ms (1000-30000)', '5000')
    .action(async (options) => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();

        let name = options.name;
        let code = options.code;
        const language = options.language;
        const description = options.description || '';
        const timeout = parseInt(options.timeout, 10);

        if (!name) {
          const answers = await inquirer.prompt([
            {
              type: 'input',
              name: 'name',
              message: 'Function name:',
              validate: (input: string) => {
                if (!input.trim()) return 'Function name is required';
                if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(input)) {
                  return 'Name must be lowercase alphanumeric with hyphens, 1-64 chars';
                }
                return true;
              },
            },
          ]);
          name = answers.name;
        }

        if (!code && !options.file) {
          const answers = await inquirer.prompt([
            {
              type: 'input',
              name: 'code',
              message: 'Enter source code (or use --file to provide a file):',
              validate: (input: string) => input.trim() !== '' || 'Code is required',
            },
          ]);
          code = answers.code;
        }

        if (options.file) {
          const filePath = path.resolve(options.file);
          if (!fs.existsSync(filePath)) {
            console.log(chalk.red(`✖ Error: File not found: ${filePath}`));
            return;
          }
          code = fs.readFileSync(filePath, 'utf8');
        }

        console.log(chalk.blue(`\n--- Deploying function "${name}" ---`));

        const result = await functions.deploy({
          name,
          code,
          language,
          description,
          timeout,
        });

        console.log(chalk.green(`\n✔ Function deployed successfully!`));
        console.log(chalk.gray(`  Name: ${result.result.name}`));
        console.log(chalk.gray(`  Version: ${result.result.version}`));
        console.log(chalk.gray(`  Language: ${result.result.language}`));
        console.log(chalk.gray(`  Timeout: ${result.result.timeout}ms`));
        console.log(chalk.gray(`  Invoke URL: ${result.result.invokeUrl}`));

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Deploy failed: ${message}`));
      }
    });

  cmd
    .command('list')
    .description('List all deployed functions')
    .action(async () => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();

        console.log(chalk.blue('\n--- Listing Functions ---'));

        const result = await functions.list();
        const { functions: funcs, total } = result.result;

        if (funcs.length === 0) {
          console.log(chalk.yellow('\n  No functions deployed yet.'));
          return;
        }

        console.log(chalk.green(`\n  Found ${total} function(s):\n`));

        funcs.forEach((func) => {
          console.log(chalk.cyan(`  ${func.name}`));
          console.log(chalk.gray(`    Version: ${func.version} | Language: ${func.language} | Timeout: ${func.timeout}ms`));
          console.log(chalk.gray(`    Description: ${func.description || 'No description'}`));
          console.log(chalk.gray(`    Created: ${func.createdAt}`));
          console.log(chalk.gray(`    Updated: ${func.updatedAt}`));
          console.log(chalk.gray(`    Invoke URL: ${func.invokeUrl}`));
          console.log('');
        });

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Failed to list functions: ${message}`));
      }
    });

  cmd
    .command('get <name>')
    .description('Get details of a specific function')
    .action(async (name: string) => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();

        console.log(chalk.blue(`\n--- Function Details: ${name} ---`));

        const result = await functions.get(name);
        const func = result.result;

        console.log(chalk.green(`\n  Function: ${func.name}`));
        console.log(chalk.gray(`  Version: ${func.version}`));
        console.log(chalk.gray(`  Language: ${func.language}`));
        console.log(chalk.gray(`  Timeout: ${func.timeout}ms`));
        console.log(chalk.gray(`  Description: ${func.description || 'No description'}`));
        console.log(chalk.gray(`  Author: ${func.author}`));
        console.log(chalk.gray(`  Created: ${func.createdAt}`));
        console.log(chalk.gray(`  Updated: ${func.updatedAt}`));
        console.log(chalk.gray(`  Invoke URL: ${func.invokeUrl}`));

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Failed to get function: ${message}`));
      }
    });

  cmd
    .command('logs <name>')
    .description('Get recent execution logs for a function')
    .option('-l, --limit <number>', 'Number of log entries to retrieve', '100')
    .action(async (name: string, options: { limit: string }) => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();
        const limit = parseInt(options.limit, 10);

        console.log(chalk.blue(`\n--- Function Logs: ${name} ---`));

        const result = await functions.logs(name, limit);
        const { logs, total } = result.result;

        if (logs.length === 0) {
          console.log(chalk.yellow('\n  No logs found for this function.'));
          return;
        }

        console.log(chalk.green(`\n  Found ${total} log entry(ies):\n`));

        logs.forEach((log) => {
          const statusColor = log.success ? chalk.green : chalk.red;
          console.log(`  ${chalk.gray(log.timestamp)} | ${chalk.cyan(log.method)} | ${statusColor(log.status)} | ${chalk.gray(`${log.duration}ms`)}`);
          if (log.error) {
            console.log(chalk.red(`    Error: ${log.error}`));
          }
        });

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Failed to get logs: ${message}`));
      }
    });

  cmd
    .command('delete <name>')
    .description('Delete a function and all its files')
    .option('-y, --yes', 'Skip confirmation prompt')
    .action(async (name: string, options: { yes: boolean }) => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();

        if (!options.yes) {
          const { confirm } = await inquirer.prompt([
            {
              type: 'confirm',
              name: 'confirm',
              message: `Are you sure you want to delete function "${name}"?`,
              default: false,
            },
          ]);

          if (!confirm) {
            console.log(chalk.yellow('\n  Deletion cancelled.'));
            return;
          }
        }

        console.log(chalk.blue(`\n--- Deleting function: ${name} ---`));

        await functions.delete(name);

        console.log(chalk.green(`\n✔ Function "${name}" deleted successfully!`));

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Failed to delete function: ${message}`));
      }
    });

  // --- File-Based Route Commands ---

  const routesCmd = cmd
    .command('routes')
    .description('Manage file-based routes');

  routesCmd
    .command('deploy')
    .description('Deploy file-based routes from a directory')
    .option('-d, --dir <path>', 'Directory containing route files (default: src/functions)')
    .option('-b, --base-path <path>', 'Base path prefix for routes', '/')
    .option('-f, --file <path>', 'Deploy a single route file')
    .option('-p, --route-path <path>', 'Route path when using --file (e.g., users/route.ts)')
    .action(async (options) => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();

        let routeFiles: { path: string; content: string }[] = [];

        if (options.file) {
          const filePath = path.resolve(options.file);
          if (!fs.existsSync(filePath)) {
            console.log(chalk.red(`✖ Error: File not found: ${filePath}`));
            return;
          }

          const content = fs.readFileSync(filePath, 'utf8');
          const routePath = options.routePath || path.basename(filePath);

          routeFiles.push({ path: routePath, content });
        } else {
          const dir = path.resolve(options.dir || 'src/functions');
          if (!fs.existsSync(dir)) {
            console.log(chalk.red(`✖ Error: Directory not found: ${dir}`));
            return;
          }

          routeFiles = findRouteFiles(dir);
        }

        if (routeFiles.length === 0) {
          console.log(chalk.yellow('\n  No route files found. Create route.ts files in your directory.'));
          console.log(chalk.gray('  Expected structure: <dir>/route.ts or <dir>/[param]/route.ts'));
          return;
        }

        console.log(chalk.blue(`\n--- Deploying ${routeFiles.length} route(s) ---`));
        routeFiles.forEach(f => console.log(chalk.gray(`  - ${f.path}`)));

        const result = await functions.deployRoutes({
          files: routeFiles,
          basePath: options.basePath,
          compile : false
        });

        console.log(chalk.green(`\n✔ Routes deployed successfully!`));
        console.log(chalk.gray(`  Total routes: ${result.result.total}`));

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Failed to deploy routes: ${message}`));
      }
    });

  routesCmd
    .command('list')
    .description('List all registered file-based routes')
    .action(async () => {
      try {
        const app = await jerayaAppWithToken();;
        const functions = app.functions();

        console.log(chalk.blue('\n--- Listing Routes ---'));

        const result = await functions.listRoutes();
        const { routes, total } = result.result;

        if (total === 0) {
          console.log(chalk.yellow('\n  No routes registered yet.'));
          return;
        }

        console.log(chalk.green(`\n  Found ${total} route(s):\n`));

        Object.entries(routes).forEach(([routeName, route]) => {
          console.log(chalk.cyan(`  ${routeName}`));
          console.log(chalk.gray(`    Methods: ${route.methods.join(', ')}`));
          console.log(chalk.gray(`    Timeout: ${route.timeout}ms`));
          console.log(chalk.gray(`    Created: ${route.createdAt}`));
          console.log(chalk.gray(`    Updated: ${route.updatedAt}`));
          console.log('');
        });

      } catch (err: unknown) {
        const error = err as { message?: string; response?: { data?: { message?: string } } };
        const message = error.response?.data?.message || error.message;
        console.log(chalk.red(`\n✖ Failed to list routes: ${message}`));
      }
    });

  return cmd;
}

export { createFunctionsCommand };
