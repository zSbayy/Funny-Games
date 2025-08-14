import { readFileSync } from 'fs';
import { join } from 'path';

interface Config {
  token: string;
  moderatorRoleId: string;
  ticketCategoryIds: string[];
  logChannels: {
    modLogs: string;
    ticketLogs: string;
  };
}

const configPath = join(__dirname, 'config.json');
const configData = JSON.parse(readFileSync(configPath, 'utf8'));

const config: Config = {
  ...configData,
  token: process.env.DISCORD_TOKEN || configData.token
};

export default config; 