import { Interaction, GuildMember, ChannelType, PermissionFlagsBits, TextChannel, ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { CustomClient } from '../types/CustomClient.js';
import config from '../config/config.json';
import * as discordTranscripts from 'discord-html-transcripts';
import { createEmbed } from '../utils/embedUtil.js';

export const name = 'interactionCreate';
export const once = false;
export async function execute(interaction: Interaction, client: CustomClient) {
  if (interaction.isCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) return;
    try {
      await command.execute(interaction, client);
    } catch (error) {
      console.error(error);
      await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'There was an error executing that command!' })], ephemeral: true });
    }
    return;
  }
  if (interaction.isStringSelectMenu() && interaction.customId === 'ticket-create') {
    const modal = new ModalBuilder()
      .setCustomId('ticket-modal')
      .setTitle('Open a Ticket')
      .addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('subject')
            .setLabel('Subject')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('description')
            .setLabel('Description')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
        ),
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId('extra')
            .setLabel('Extra Info (optional)')
            .setStyle(TextInputStyle.Short)
            .setRequired(false)
        )
      );
    await interaction.showModal(modal);
    return;
  }
  if (interaction.isModalSubmit() && interaction.customId === 'ticket-modal') {
    const member = interaction.member as GuildMember;
    const subject = interaction.fields.getTextInputValue('subject');
    const description = interaction.fields.getTextInputValue('description');
    const extra = interaction.fields.getTextInputValue('extra');
    const categoryId = config.ticketCategoryIds[0];
    const channelName = `ticket-${member.user.username}`;
    const guild = interaction.guild;
    if (!guild) return;
    const existing = guild.channels.cache.find(c => c.name === channelName && c.parentId === categoryId);
    if (existing) {
      await interaction.reply({ embeds: [createEmbed({ title: 'Ticket Exists', description: 'You already have an open ticket.' })], ephemeral: true });
      return;
    }
    const channel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      parent: categoryId,
      permissionOverwrites: [
        { id: guild.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
        { id: member.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        { id: config.moderatorRoleId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
      ],
    });
    const ticketContent = `\`\`\`
Subject: ${subject}
Description: ${description}
${extra ? `Extra: ${extra}` : ''}
\`\`\``;
    const closeButton = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('ticket-close')
        .setLabel('Close Ticket')
        .setStyle(ButtonStyle.Danger)
    );
    await channel.send({ embeds: [createEmbed({ title: '🎫 New Ticket', description: `Welcome <@${member.id}>! A staff member will be with you shortly.\n${ticketContent}` })], components: [closeButton] });
    await interaction.reply({ embeds: [createEmbed({ title: 'Ticket Created', description: `Your ticket has been created: <#${channel.id}>` })], ephemeral: true });
    const logChannel = guild.channels.cache.get(config.logChannels.ticketLogs) as TextChannel;
    if (logChannel && logChannel.isTextBased()) {
      try {
        await logChannel.send({ embeds: [createEmbed({ title: '🎫 Ticket Created', description: `Ticket by <@${member.id}>: <#${channel.id}>\nSubject: ${subject}` })] });
      } catch (error) {
        console.error('Failed to send ticket creation log:', error);
      }
    }
    return;
  }
  if (interaction.isButton() && interaction.customId === 'ticket-close') {
    const channel = interaction.channel as TextChannel;
    try {
      const transcript = await discordTranscripts.createTranscript(channel, { poweredBy: false });
      const logChannel = channel.guild.channels.cache.get(config.logChannels.ticketLogs) as TextChannel;
      if (logChannel && logChannel.isTextBased()) {
        try {
          await logChannel.send({ embeds: [createEmbed({ title: '📄 Ticket Transcript', description: `Transcript for <#${channel.id}>` })], files: [transcript] });
        } catch (error) {
          console.error('Failed to send ticket transcript:', error);
        }
      }
      await interaction.reply({ embeds: [createEmbed({ title: 'Ticket Closed', description: 'Ticket closed. Transcript sent to logs.' })], ephemeral: true });
      setTimeout(() => channel.delete().catch(() => {}), 2000);
    } catch (error) {
      await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'Failed to generate or send transcript.' })], ephemeral: true });
    }
    return;
  }
  if (interaction.isStringSelectMenu() && interaction.customId.startsWith('timeout-duration-')) {
    const targetId = interaction.customId.replace('timeout-duration-', '');
    const durationSecs = parseInt(interaction.values[0], 10);
    const durationMs = durationSecs * 1000;
    const reason = (client as any).timeoutContext?.reason || 'No reason provided.';
    const moderatorId = (client as any).timeoutContext?.moderatorId;
    const guild = interaction.guild;
    if (!guild) return;
    const target = await guild.members.fetch(targetId).catch(() => null);
    if (!target) {
      await interaction.reply({ embeds: [createEmbed({ title: 'User Not Found', description: 'User not found.' })], ephemeral: true });
      return;
    }
    try {
      await target.timeout(durationMs, reason);
      await interaction.reply({ embeds: [createEmbed({ title: 'User Timed Out', description: `✅ <@${target.id}> has been timed out for ${formatDuration(durationSecs)}.\nReason: ${reason}` })], ephemeral: false });
    } catch (error) {
      await interaction.reply({ embeds: [createEmbed({ title: 'Error', description: 'Failed to timeout user. Do I have the right permissions?' })], ephemeral: true });
    }
    return;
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