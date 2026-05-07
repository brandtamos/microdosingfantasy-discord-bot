const { Client, GatewayIntentBits, messageLink, Partials, Options, AttachmentBuilder } = require('discord.js');

//discord.js cache config. use this to keep virtual memory from ballooning out of control
const MESSAGE_CACHE_SIZE = 50;
const MEMBER_CACHE_SIZE = 200;
const SWEEP_INTERVAL = 3600;
const MESSAGE_LIFETIME = 1800;
const MAX_MESSAGE_LENGTH = 2000;

const client = new Client({ intents: [GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions],
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],

    //makecache options set hard limits on cache sizes
    makeCache: Options.cacheWithLimits({
        MessageManager: MESSAGE_CACHE_SIZE, 
        GuildMemberManager: { 
            maxSize: MEMBER_CACHE_SIZE,
            keepOverLimit: (member) => member.id === client.user.id, 
        },
        ThreadManager: 0, //disabling thread caching saves a lot of memory
    }),
    
    //sweepers periodically clean up global caches based on age/activity
    sweepers: {
        ...Options.DefaultSweeperSettings,
        users: { 
            interval: SWEEP_INTERVAL, 
            filter: () => (user) => user.id !== client.user.id && user.bot, //it's important to not remove the bot itself from the cache
        },
        messages: {
            interval: SWEEP_INTERVAL,
            lifetime: MESSAGE_LIFETIME,
        },
        guildMembers: {
            interval: SWEEP_INTERVAL,
            filter: () => (member) => !member.user.bot && (Date.now() - member.joinedTimestamp > 3600000), 
        }
    } 
});

require('dotenv').config();
const storage = require('node-persist');
const commands = require('./commands.js');
const gdrive = require('./gdrive.js');

const start = async function(){
    await storage.init({dir: 'storage'});

}
start();


//listen for messages
client.on("messageCreate", async msg => {

    // ignore messages from bots, including self
    if (msg.author.bot) return;

    const command = msg.content.split(/\s+/)[0].toLowerCase();

    commands.checkForCommand(msg, command);


    switch(command){
        case "!help":
            postHelp(msg);
            break;
        case "!addcommand":
            if(userIsMod(msg)) await commands.addCommand(msg);
            break;
        case "!removecommand":
            if(userIsMod(msg)) await commands.removeCommand(msg);
            break;
        case "!creature":
            await gdrive.getRandomImage(msg);
            break;
        default:
            break;
    }
});

function postHelp(msg){
    let response = '`!help` - display this message\n';


    //populate the rest of the help list from stored commands
    let commandList = commands.getCommands();
    commandList.forEach((command) => {
        let newHelpLine = "`" + command.command + "` - " + command.description + "\n";
        response = response + newHelpLine;
    });
    msg.channel.send(response);
}

function userIsMod(msg){
    return msg.member.roles.cache.find(r => r.name.toUpperCase() === "MOD")
}

client.login(process.env.BOT_TOKEN).catch(err => {
    console.error(err);
    process.exit();
});

process.on("exit",  () => {
    console.log('destroying bot client');
    client.destroy();
});