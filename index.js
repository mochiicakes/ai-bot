// Discord + Gemini via REST (no @google/generative-ai needed)
require('dotenv').config();
console.log('Gemini key loaded?', !!process.env.GEMINI_API_KEY, 
            'prefix:', (process.env.GEMINI_API_KEY||'').slice(0,4));

const { Client, GatewayIntentBits } = require('discord.js');

const DISCORD_TOKEN = process.env.DISCORD_BOT_TOKEN;
const GEMINI_KEY    = process.env.GEMINI_API_KEY;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent // turn ON in Dev Portal if you want to read text
  ],
});

client.once('ready', () => console.log(`✅ Logged in as ${client.user.tag}`));

client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;
  if (!msg.mentions.has(client.user)) return;

  const prompt = (msg.content || '').replace(/<@!?\d+>/g, '').trim();
  const thinking = await msg.reply('Generating response...');

  try {
    // REST call to Gemini 1.5 Flash
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt || "Say hi briefly." }] }]
    };

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!r.ok) {
      const errText = await r.text();
      console.error('Gemini error:', r.status, errText);
      return thinking.edit('⚠️ Gemini API error (rate limit, key, or network).');
    }

    const data = await r.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      '...';

    await thinking.edit(text);
  } catch (e) {
    console.error(e);
    await thinking.edit('⚠️ Network or API error talking to Gemini.');
  }
});

client.login(DISCORD_TOKEN);
