import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, TextChannel } from 'discord.js';
import config from '../../config/config.json';
import { createEmbed } from '../../utils/embedUtil.js';
import { CustomClient } from '../../types/CustomClient.js';

export const data = new SlashCommandBuilder()
  .setName('clear-chat')
  .setDescription('Delete all messages in the current channel (Moderator only).');

export async function execute(interaction: ChatInputCommandInteraction, client: CustomClient) {
  const moderatorRoleId = config.moderatorRoleId;
  const member = interaction.member as GuildMember;
  if (!member.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You do not have permission to use this command.' })], ephemeral: true });
  }
  const channel = interaction.channel as TextChannel;
  if (!channel) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'This command can only be used in a text channel.' })], ephemeral: true });
  }
  try {
    let deleted;
    do {
      deleted = await channel.bulkDelete(100, true);
    } while (deleted.size === 100);
    await interaction.reply({ embeds: [createEmbed({ title: 'Chat Cleared', description: 'All messages have been deleted in this channel.' })] });
  } catch (error) {
    await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'Failed to clear chat. Do I have the right permissions?' })], ephemeral: true });
  }
} 