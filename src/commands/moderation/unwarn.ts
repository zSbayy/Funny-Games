import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember, TextChannel } from 'discord.js';
import fs from 'fs';
import path from 'path';
import config from '../../config/config.json';
import { createEmbed } from '../../utils/embedUtil.js';
import { CustomClient } from '../../types/CustomClient.js';

const WARN_DATA_PATH = path.join(__dirname, '../../data/warns.json');

function getWarns(): Record<string, number> {
  if (!fs.existsSync(WARN_DATA_PATH)) return {};
  return JSON.parse(fs.readFileSync(WARN_DATA_PATH, 'utf8'));
}

function saveWarns(warns: Record<string, number>) {
  fs.writeFileSync(WARN_DATA_PATH, JSON.stringify(warns, null, 2));
}

export const data = new SlashCommandBuilder()
  .setName('unwarn')
  .setDescription('Remove a warning from a user.')
  .addUserOption(option => option.setName('user').setDescription('User to unwarn').setRequired(true))
  .addStringOption(option => option.setName('reason').setDescription('Reason for unwarning').setRequired(false));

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
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You cannot unwarn another moderator.' })], ephemeral: true });
  }

  const warns = getWarns();
  const userId = target.id;
  if (!warns[userId] || warns[userId] <= 0) {
    return interaction.reply({ embeds: [createEmbed({ title: 'No Warnings', description: 'This user has no warnings to remove.' })], ephemeral: true });
  }
  warns[userId] -= 1;
  if (warns[userId] === 0) {
    delete warns[userId];
  }
  saveWarns(warns);

  await interaction.reply({ embeds: [createEmbed({
    title: 'Warning Removed',
    description: `<@${target.id}>'s warning has been removed.\nReason: ${reason}\nCurrent Warn Count: ${warns[userId] || 0}`
  })] });

  const logChannel = interaction.guild?.channels.cache.get(config.logChannels.modLogs) as TextChannel;
  if (logChannel) {
    await logChannel.send({ embeds: [createEmbed({
      title: 'Warning Removed',
      description: `**User:** <@${target.id}>\n**Moderator:** <@${member.id}>\n**Reason:** ${reason}\n**Warn Count:** ${warns[userId] || 0}`
    })] });
  }
} 