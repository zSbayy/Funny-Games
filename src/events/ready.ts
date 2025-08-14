import { Client, REST, Routes, SlashCommandBuilder } from 'discord.js';
import { readdirSync, statSync } from 'fs';
import path from 'path';
import config from '../config/config.json';
import { CustomClient } from '../types/CustomClient.js';

function getAllCommandFiles(dir: string): string[] {
  let results: string[] = [];
  const list = readdirSync(dir);
  for (const file of list) {
    const filePath = path.join(dir, file);
    const stat = statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllCommandFiles(filePath));
    } else if (file.endsWith('.ts') || file.endsWith('.js')) {
      results.push(filePath);
    }
  }
  return results;
}

export const name = 'ready';
export const once = true;
export async function execute(client: CustomClient) {
  console.log(`✅ Logged in as ${client.user?.tag ?? 'Unknown User'}`);

  const commands: any[] = [];
  const commandsPath = path.join(__dirname, '../commands');
  const commandFiles = getAllCommandFiles(commandsPath);

  for (const filePath of commandFiles) {
    const commandModule = await import(filePath);
    const command = commandModule.default || commandModule;
    if (command.data && command.execute) {
      if (!client.commands.has(command.data.name)) {
        commands.push(command.data.toJSON());
        client.commands.set(command.data.name, command);
      } else {
        console.warn(`Duplicate command name detected: ${command.data.name}. Skipping.`);
      }
    }
  }

  if (commands.length > 0) {
    console.log(`Loaded commands: ${commands.map(cmd => cmd.name).join(', ')}`);
  } else {
    console.log('No commands loaded.');
  }

  const rest = new REST({ version: '10' }).setToken(config.token);
  try {
    console.log('📡 Registering global slash commands...');
    await rest.put(
      Routes.applicationCommands(client.user!.id),
      { body: commands }
    );
    console.log('✅ Slash commands registered!');
  } catch (error) {
    console.error('❌ Failed to register commands:', error);
  }
} 