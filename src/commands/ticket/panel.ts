import { SlashCommandBuilder, ChatInputCommandInteraction, ActionRowBuilder, StringSelectMenuBuilder, TextChannel, GuildMember } from 'discord.js';
import config from '../../config/config.json';
import { createEmbed } from '../../utils/embedUtil.js';

export const data = new SlashCommandBuilder()
  .setName('panel')
  .setDescription('Show the ticket panel with dropdown menu.');

export async function execute(interaction: ChatInputCommandInteraction) {
  const moderatorRoleId = config.moderatorRoleId;
  const member = interaction.member as GuildMember;
  if (!member.roles.cache.has(moderatorRoleId)) {
    return interaction.reply({ embeds: [createEmbed({ title: 'Permission Denied', description: 'You do not have permission to use this command.' })], ephemeral: true });
  }
  const menu = new StringSelectMenuBuilder()
    .setCustomId('ticket-create')
    .setPlaceholder('Select a ticket type...')
    .addOptions([
      { label: 'Tickets för tryout', value: 'general', description: 'Öppna en biljett för tryout' },
      { label: 'Tickets inför köp', value: 'report', description: 'Öppna en biljett för köp' },
    ]);
  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
  await interaction.reply({ embeds: [createEmbed({ description: 'Panel sent!' })], ephemeral: true });
  const channel = interaction.channel as TextChannel;
  await channel.send({
    embeds: [createEmbed({
      title: 'Biljett Panel',
      description:
        `**Tickets för tryout**\n\n` +
        `Använd denna sektion för att ansöka om tryout till vårt team. Teamet försöker svara på alla biljetter inom 12-24 timmar. För tryout-ansökningar, vänligen inkludera information om din erfarenhet och varför du vill bli en del av teamet. Detta kommer dramatiskt att öka tiden det tar för att få ditt stöd.\n\n` +
        `**Tickets inför köp**\n\n` +
        `Använd denna sektion för att skapa biljetter relaterade till köp och transaktioner. Detta hjälper oss att spåra köpfrågor när support kanske inte är tillgänglig. Du ska inte använda denna sektion för att rapportera in-game problem eller buggar. Kom ihåg att om du inte tillhandahåller bevis kan din biljett stängas utan varning.\n\n` +
        `*Vänligen öppna endast en biljett relaterad till kategorin listad nedan, alla olämpliga eller inaktiva biljetter kommer att stängas automatiskt och kan leda till en varning för missbruk av biljettsystemet.*`
    })],
    components: [row]
  });
} 