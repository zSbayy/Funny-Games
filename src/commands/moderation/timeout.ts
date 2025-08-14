import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, TextChannel } from 'discord.js';
import config from '../../config/config.json';
import { createEmbed } from '../../utils/embedUtil.js';
import { CustomClient } from '../../types/CustomClient.js';

export const data = new SlashCommandBuilder()
  .setName('timeout')
  .setDescription('Timeout a user for a specified duration.')
  .addUserOption(option => option.setName('user').setDescription('User to timeout').setRequired(true))
  .addStringOption(option => option.setName('duration').setDescription('Timeout duration').setRequired(true)
    .addChoices(
      { name: '60 secs', value: '60' },
      { name: '5 mins', value: '300' },
      { name: '10 mins', value: '600' },
      { name: '1 hour', value: '3600' },
      { name: '1 day', value: '86400' },
      { name: '1 week', value: '604800' },
    ))
  .addStringOption(option => option.setName('reason').setDescription('Reason for timeout').setRequired(false));

export async function execute(interaction: ChatInputCommandInteraction, client: CustomClient) {
  const moderatorRoleId = config.moderatorRoleId;
  const member = interaction.member as GuildMember;
  if (!member.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You do not have permission to use this command.' })], ephemeral: true });
  }
  const target = interaction.options.getMember('user') as GuildMember;
  const durationSecs = parseInt(interaction.options.getString('duration', true), 10);
  const durationMs = durationSecs * 1000;
  const reason = interaction.options.getString('reason') || 'No reason provided.';

  if (!target) {
    return interaction.reply({ embeds: [createEmbed({ title: 'User Not Found', description: 'User not found.' })], ephemeral: true });
  }
  if (target.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You cannot timeout another moderator.' })], ephemeral: true });
  }
  try {
    await target.timeout(durationMs, reason);
    await interaction.reply({ embeds: [createEmbed({ title: 'User Timed Out', description: `${target.user.tag} has been timed out for ${formatDuration(durationSecs)}.\nReason: ${reason}` })] });
    const logChannel = interaction.guild?.channels.cache.get(config.logChannels.modLogs) as TextChannel;
    if (logChannel) {
      await logChannel.send({ embeds: [createEmbed({
        title: 'Timeout Issued',
        description: `**User:** <@${target.id}>\n**Moderator:** <@${member.id}>\n**Duration:** ${formatDuration(durationSecs)}\n**Reason:** ${reason}`
      })] });
    }
  } catch (error) {
    await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'Failed to timeout user. Do I have the right permissions?' })], ephemeral: true });
  }
}

function formatDuration(secs: number): string {
  if (secs === 60) return '60 seconds';
  if (secs === 300) return '5 minutes';
  if (secs === 600) return '10 minutes';
  if (secs === 3600) return '1 hour';
  if (secs === 86400) return '1 day';
  if (secs === 604800) return '1 week';
  return `${secs} seconds`;
} 