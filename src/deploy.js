const path = require('path');
const fs = require('fs');
const chalk = require('chalk');
const FormData = require('form-data');
const mime = require('mime-types');
const api = require('./api');

function getAllFiles(dir, baseDir, files = []) {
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

async function deploy() {
  console.log(chalk.blue('\n--- Deploying Project ---'));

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

  const files = getAllFiles(distPath, distPath);

  console.log(
    chalk.gray(
      `Deploying ${projectMeta.type} "${projectMeta.name}" with ${files.length} file(s) from "${distFolder}/"...`,
    ),
  );

  try {
    const formData = new FormData();

    formData.append(
      'app_id',
      '5de36be3-8b0b-48a3-83c4-3a77d20445d4',
    );

    for (const file of files) {
      formData.append(
        'files',
        fs.createReadStream(file.fullPath),
        {
          filename: file.relativePath,
          contentType:
            mime.lookup(file.fullPath) ||
            'application/octet-stream',
        },
      );
    }

    const result = await api.post(
      'deploy',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      },
    );

    console.log('result', result);

    console.log(chalk.green(`\n✔ Successfully deployed "${projectMeta.name}"!`));
    console.log(
      chalk.green(
        `📦 Uploaded ${result.uploaded || files.length} file(s)`,
      ),
    );

    if (result.files) {
      console.log(chalk.gray(`Stored files:`));

      result.files.forEach((file) => {
        console.log(chalk.cyan(` - ${file.path}`));
      });
    }
  } catch (err) {
    console.error(err);

    console.log(
      chalk.red(
        `\n✖ Deployment failed: ${err.response?.data?.message || err.message
        }`,
      ),
    );
  }
}

module.exports = { deploy };