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
  .setName('warn')
  .setDescription('Warn a user. Escalates punishment with more warnings.')
  .addUserOption(option => option.setName('user').setDescription('User to warn').setRequired(true))
  .addStringOption(option => option.setName('reason').setDescription('Reason for warning').setRequired(false));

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
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You cannot warn another moderator.' })], ephemeral: true });
  }

  const warns = getWarns();
  const userId = target.id;
  warns[userId] = (warns[userId] || 0) + 1;
  saveWarns(warns);

  let actionMsg = '';
  if (warns[userId] === 1) {
    actionMsg = 'This is their first warning.';
  } else if (warns[userId] === 2) {
    try {
      await target.timeout(30 * 60 * 1000, '2nd warning: 30 minute mute.');
      actionMsg = 'User has been muted for 30 minutes (2nd warning).';
    } catch {
      actionMsg = 'Failed to mute user for 30 minutes.';
    }
  } else if (warns[userId] === 3) {
    try {
      await target.timeout(7 * 24 * 60 * 60 * 1000, '3rd warning: 7 day timeout.');
      actionMsg = 'User has been timed out for 7 days (3rd warning).';
    } catch {
      actionMsg = 'Failed to timeout user for 7 days.';
    }
  } else if (warns[userId] >= 4) {
    try {
      await target.ban({ reason: '4th warning: ban.' });
      actionMsg = 'User has been banned (4th warning).';
    } catch {
      actionMsg = 'Failed to ban user.';
    }
    warns[userId] = 0;
    saveWarns(warns);
  }

  await interaction.reply({ embeds: [createEmbed({
    title: 'User Warned',
    description: `<@${target.id}> has been warned.\nReason: ${reason}\n${actionMsg}`
  })] });

  const logChannel = interaction.guild?.channels.cache.get(config.logChannels.modLogs) as TextChannel;
  if (logChannel) {
    await logChannel.send({ embeds: [createEmbed({
      title: 'User Warned',
      description: `**User:** <@${target.id}>\n**Moderator:** <@${member.id}>\n**Reason:** ${reason}\n**Warn Count:** ${warns[userId]}`
    })] });
  }
} 