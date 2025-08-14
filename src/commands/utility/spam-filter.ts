import { Client, Message } from 'discord.js';

const MESSAGE_LIMIT = 5;
const TIME_WINDOW = 7000;
const SIMILARITY_THRESHOLD = 0.85;
const WARNING_EXPIRE = 60 * 1000;

const userMessages: Map<string, Message[]> = new Map();
const userWarnings: Map<string, number> = new Map();

function similarity(a: string, b: string): number {
  const setA = new Set(a.toLowerCase().split(/\s+/));
  const setB = new Set(b.toLowerCase().split(/\s+/));
  const intersection = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

function areMessagesSimilar(messages: Message[]): boolean {
  if (messages.length < 2) return false;
  for (let i = 1; i < messages.length; i++) {
    if (similarity(messages[i - 1].content, messages[i].content) < SIMILARITY_THRESHOLD) {
      return false;
    }
  }
  return true;
}

export function registerSpamFilter(client: Client) {
  client.on('messageCreate', async (message) => {
    try {
      if (message.author.bot || !message.guild) return;
      const userId = message.author.id;
      const now = Date.now();
      let messages = userMessages.get(userId) || [];
      messages.push(message);
      messages = messages.filter((msg) => now - msg.createdTimestamp < TIME_WINDOW);
      userMessages.set(userId, messages);
      if (messages.length >= MESSAGE_LIMIT && areMessagesSimilar(messages)) {
        const lastWarn = userWarnings.get(userId);
        if (!lastWarn || now - lastWarn > WARNING_EXPIRE) {
          for (const msg of messages) {
            if (msg.deletable) {
              await msg.delete().catch(() => {});
            }
          }
          await message.channel.send({
            content: `<@${userId}>, please do not spam repeated messages. Continued spam will result in a kick.`
          });
          userWarnings.set(userId, now);
          userMessages.set(userId, []);
        } else {
          const member = await message.guild.members.fetch(userId);
          if (member.kickable) {
            await member.kick('Spamming after warning (detected by spam filter)');
            await message.channel.send({
              content: `<@${userId}> was kicked for repeated spamming.`
            });
            console.log(`Kicked user ${userId} (${member.user.tag}) for repeated spamming.`);
          } else {
            console.log(`Could not kick user ${userId} (${member.user.tag}): Not kickable (role hierarchy or owner).`);
          }
          userWarnings.delete(userId);
          userMessages.delete(userId);
        }
      }
    } catch (err) {
      console.error('Error in spam filter:', err);
    }
  });
}
