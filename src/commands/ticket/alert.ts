import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, EmbedBuilder, TextChannel } from 'discord.js';
import config from '../../config/config.json';
import { createEmbed } from '../../utils/embedUtil.js';
import { CustomClient } from '../../types/CustomClient.js';

export const data = new SlashCommandBuilder()
  .setName('alert')
  .setDescription('Send an alert message to a channel.')
  .addStringOption(option => option.setName('message').setDescription('Alert message').setRequired(true));

export async function execute(interaction: ChatInputCommandInteraction, client: CustomClient) {
  const moderatorRoleId = config.moderatorRoleId;
  const member = interaction.member as GuildMember;
  if (!member.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You do not have permission to use this command.' })], ephemeral: true });
  }
  const message = interaction.options.getString('message', true);
  try {
    const embed = createEmbed({ title: 'Alert', description: message });
    if (interaction.channel && interaction.channel instanceof TextChannel) {
      await interaction.channel.send({ embeds: [embed] });
      await interaction.reply({ embeds: [createEmbed({ description: 'Alert sent!' })], ephemeral: true });
      const logChannel = interaction.guild?.channels.cache.get(config.logChannels.modLogs) as TextChannel;
      if (logChannel) {
        await logChannel.send({ embeds: [createEmbed({
          title: 'Alert Sent',
          description: `**Moderator:** <@${member.id}>\n**Message:** ${message}`
        })] });
      }
    } else {
      await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'This command can only be used in a text channel.' })], ephemeral: true });
    }
  } catch (error) {
    await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'Failed to send alert.' })], ephemeral: true });
  }
} 