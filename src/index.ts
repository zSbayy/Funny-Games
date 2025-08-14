import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { CustomClient } from './types/CustomClient.js';
import config from './config/config.json';
import { loadCommands } from './utils/commandLoader.js';
import { loadEvents } from './utils/eventLoader.js';
import { registerSpamFilter } from './commands/utility/spam-filter.js';


const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
}) as CustomClient;


client.commands = new Collection();

debugger;

loadEvents(client);
registerSpamFilter(client);

client.login(config.token);