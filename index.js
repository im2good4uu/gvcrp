const { Client, GatewayIntentBits } = require('discord.js');
const crypto = require('crypto'); // for generating random codes

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const CIVILIAN_ROLE = "Civilian";
const VERIFY_CHANNEL = "unverified-bot-commands";

// Track codes: code -> userId
const codes = new Map();

client.once('clientReady', () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// Generate random code
function generateCode(length = 6) {
    return crypto.randomBytes(length).toString('hex').toUpperCase().slice(0, length);
}

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    // --------------------------
    // Command to create a new civilian
    // --------------------------
    if (message.content.toLowerCase() === "!newcivilian") {
        const code = generateCode();
        codes.set(code, message.author.id);
        try {
            await message.author.send(`Your verification code for Civilian role: \`${code}\``);
            message.reply("I’ve sent you a DM with your verification code. Use it in #unverified-bot-commands to get the Civilian role.");
        } catch (err) {
            message.reply("I couldn't send you a DM. Make sure your DMs are open.");
        }
        return;
    }

    // --------------------------
    // Verification command
    // --------------------------
    if (message.channel.name !== VERIFY_CHANNEL) return;

    const args = message.content.split(" ");
    if (args[0].toLowerCase() !== "!verify") return;

    const code = args[1];
    if (!code) return message.reply("You must provide your verification code: `!verify <code>`");

    const userId = codes.get(code);
    if (!userId) return message.reply("Invalid or already used verification code.");
    if (userId !== message.author.id) return message.reply("This code is not for you.");

    const guild = message.guild;
    const member = guild.members.cache.get(message.author.id);
    const role = guild.roles.cache.find(r => r.name === CIVILIAN_ROLE);

    if (!role) return message.reply("Civilian role not found.");

    const botMember = guild.members.cache.get(client.user.id);
    if (!botMember.permissions.has("ManageRoles")) return message.reply("I can't manage roles.");

    try {
        await member.roles.add(role);
        codes.delete(code); // mark code as used
        message.reply("You have been given the Civilian role!");
    } catch (err) {
        console.error(err);
        message.reply("I couldn't assign the role. Check role hierarchy.");
    }
});

client.login('const token = process.env.TOKEN;');