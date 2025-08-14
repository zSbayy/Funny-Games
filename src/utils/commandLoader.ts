import { Client } from 'discord.js';
import { CustomClient } from '../types/CustomClient';
import fs from 'fs';
import path from 'path';

function getAllCommandFiles(dir: string): string[] {
  let results: string[] = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllCommandFiles(filePath));
    } else if (file.endsWith('.ts') || file.endsWith('.js')) {
      results.push(filePath);
    }
  }
  return results;
}

export function loadCommands(client: CustomClient) {
  const commandsPath = path.join(__dirname, '../commands');
  if (!fs.existsSync(commandsPath)) return;
  const commandFiles = getAllCommandFiles(commandsPath);

  for (const file of commandFiles) {
    const command = require(file);
    if (command.data && command.execute) {
      client.commands.set(command.data.name, command);
    }
  }
} 