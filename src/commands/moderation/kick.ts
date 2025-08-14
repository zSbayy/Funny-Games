import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, TextChannel } from 'discord.js';
import config from '../../config/config.json';
import { createEmbed } from '../../utils/embedUtil.js';
import { CustomClient } from '../../types/CustomClient.js';

export const data = new SlashCommandBuilder()
  .setName('kick')
  .setDescription('Kick a user from the server.')
  .addUserOption(option => option.setName('user').setDescription('User to kick').setRequired(true))
  .addStringOption(option => option.setName('reason').setDescription('Reason for kick').setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction, client: CustomClient) {
  const moderatorRoleId = config.moderatorRoleId;
  const member = interaction.member as GuildMember;
  if (!member.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You do not have permission to use this command.' })], ephemeral: true });
  }
  const target = interaction.options.getMember('user') as GuildMember;
  const reason = interaction.options.getString('reason') || 'No reason provided.';

  if (!target) {
    return interaction.reply({ embeds: [createEmbed({ title: 'User Not Found', description: 'User not found.' })], ephemeral: true });
  }
  if (target.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You cannot kick another moderator.' })], ephemeral: true });
  }
  try {
    await target.kick(reason);
    await interaction.reply({ embeds: [createEmbed({ title: 'User Kicked', description: `${target.user.tag} has been kicked.\nReason: ${reason}` })] });
    const logChannel = interaction.guild?.channels.cache.get(config.logChannels.modLogs) as TextChannel;
    if (logChannel) {
      await logChannel.send({ embeds: [createEmbed({
        title: 'User Kicked',
        description: `**User:** <@${target.id}>\n**Moderator:** <@${member.id}>\n**Reason:** ${reason}`
      })] });
    }
  } catch (error) {
    await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'Failed to kick user. Do I have the right permissions?' })], ephemeral: true });
  }
} 