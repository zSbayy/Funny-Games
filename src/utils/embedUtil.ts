import { EmbedBuilder } from 'discord.js';

const CYAN = 0x00bcd4;

export function createEmbed(options: { title?: string; description?: string; fields?: any[]; footer?: string; }) {
  const embed = new EmbedBuilder()
    .setColor(CYAN);
  if (options.title) embed.setTitle(options.title);
  if (options.description) embed.setDescription(options.description);
  if (options.fields) embed.addFields(options.fields);
  if (options.footer) embed.setFooter({ text: options.footer });
  embed.setTimestamp();
  return embed;
} 