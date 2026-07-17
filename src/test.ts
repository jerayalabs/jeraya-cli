import path from 'path';
import fs from 'fs';
import { execSync } from 'child_process';
import chalk from 'chalk';
import inquirer from 'inquirer';
import api from './api';
import open from 'open';
import jeraya from './libs/jeraya-app'

import configStore = require('./libs/config-store');

interface Answers {
  projectType: string;
  projectName: string;
}

interface CreateResponse {
  error?: string;
  app?: {
    id: string;
    slug: string;
    name: string;
  };
}

interface ProjectConfig {
  appId: string;
  name: string;
  slug: string;
  type: string;
  distFolder: string;
  version: string;
}

async function test(): Promise<void> {
  console.log(chalk.blue('\n--- Create a New Project ---'));


  const baseId = configStore.get('baseId');

  const app = jeraya();

  const {token} = await jeraya().auth.getTokenByApiKey(baseId);

  console.log('token', token);

  app.setToken(token);

  const functions = app.functions();

  const deploy = await functions.deploy({ 
    name: 'hello', 
    code: 'export const handler = async (ctx) => { return { body: { message: "Hello" } }; };',
  });

  console.log('deploy result', deploy);

  const list = await functions.list();
  console.log('list', list);


}

export { test };
