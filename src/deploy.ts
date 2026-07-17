import path from 'path';
import fs from 'fs';
import chalk from 'chalk';
import FormData from 'form-data';
import mime from 'mime-types';
import api from './api';

interface FileEntry {
  fullPath: string;
  relativePath: string;
}

interface ProjectMeta {
  appId?: string;
  name?: string;
  type?: string;
  distFolder?: string;
}

interface DeployResult {
  uploaded?: number;
  files?: { path: string }[];
}

function getAllFiles(dir: string, baseDir: string, files: FileEntry[] = []): FileEntry[] {
  if (!fs.existsSync(dir)) {
    return files;
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      getAllFiles(fullPath, baseDir, files);
    } else {
      files.push({
        fullPath,
        relativePath: path.relative(baseDir, fullPath).replace(/\\/g, '/'),
      });
    }
  }

  return files;
}

async function deploy(): Promise<void> {
  console.log(chalk.blue('\n--- Deploying Project ---'));

  const configPath = path.join(process.cwd(), '.jeraya-config.json');

  if (!fs.existsSync(configPath)) {
    console.log(
      chalk.red('✖ Error: No .jeraya-config.json found.'),
    );
    console.log(chalk.gray('  Make sure you are inside a Jeraya project folder.'));
    return;
  }

  const projectMeta: ProjectMeta = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  if (!projectMeta.appId) {
    console.log(
      chalk.red('✖ Error: Project config is missing "appId".'),
    );
    console.log(chalk.gray('  Please re-run `jeraya init` or check your .jeraya-config.json.'));
    return;
  }

  const distFolder = projectMeta.distFolder || 'dist';
  const distPath = path.join(process.cwd(), distFolder);

  if (!fs.existsSync(distPath)) {
    console.log(
      chalk.red(`✖ Error: "${distFolder}" folder does not exist.`),
    );
    return;
  }

  const files = getAllFiles(distPath, distPath);

  if (files.length === 0) {
    console.log(
      chalk.yellow(`⚠ Warning: "${distFolder}" folder is empty. Nothing to deploy.`),
    );
    return;
  }

  console.log(
    chalk.gray(
      `Deploying ${projectMeta.type || 'project'} "${projectMeta.name}" (${files.length} file(s) from "${distFolder}/")...`,
    ),
  );

  try {
    const formData = new FormData();

    formData.append('app_id', projectMeta.appId);

    for (const file of files) {
      formData.append(
        'files',
        fs.createReadStream(file.fullPath),
        {
          filename: file.relativePath,
          contentType: mime.lookup(file.fullPath) || 'application/octet-stream',
        },
      );
    }

    const result = await api.post<DeployResult>(
      'deploy',
      formData as unknown as Record<string, unknown>,
      {
        headers: {
          ...formData.getHeaders(),
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      },
    );

    console.log(chalk.green(`\n✔ Successfully deployed "${projectMeta.name}"!`));
    console.log(
      chalk.green(`📦 Uploaded ${result.uploaded || files.length} file(s)`),
    );

    if (result.files) {
      console.log(chalk.gray('Stored files:'));
      result.files.forEach((file) => {
        console.log(chalk.cyan(` - ${file.path}`));
      });
    }
  } catch (err: unknown) {
    const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
    const message = axiosErr.response?.data?.message || axiosErr.message;
    console.log(chalk.red(`\n✖ Deployment failed: ${message}`));
  }
}

export { deploy };
