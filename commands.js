const storage = require('node-persist');

let commandList = [];

//async start functions
const start = async function(){
  await storage.init({dir: 'storage'});

    //load help commands into memory on app start
    let storedCommands = await storage.getItem("storedCommands");
    if (typeof storedCommands != 'undefined'){
        commandList = storedCommands;
    }
}
start();


function checkForCommand(msg, command){
    let commandObject = commandList.find(commandObj => commandObj.command == command);
    if(commandObject){
        msg.channel.send(commandObject.commandText);
        return;
    }
}


async function addCommand(msg){
    try{
        if(!msg.content.includes("|")){
            msg.reply("Sorry, I didn't understand that! Make sure your request is formatted in the form of:\n`!addcommand commmandName commandDescription | commandOutput`");
            return;
        }
        let splitMessage = msg.content.split(" ");
        let newCommand = splitMessage[1].toLowerCase();
        if(newCommand.charAt(0) != '!'){
            newCommand = "!" + newCommand;
        }

        //trim off commands to get just the text we need
        splitMessage.shift();
        splitMessage.shift();


        let rejoinedText = splitMessage.join(" ");
        let commandDescription = rejoinedText.split("|")[0];
        let commandText = rejoinedText.split("|")[1];
        let commandObject = {
            command: newCommand,
            description: commandDescription,
            commandText: commandText
        };

        let commandExists = false;
        commandExists = commandList.some(command => command.command == newCommand);

        if(commandExists){
            msg.reply("Command `" + newCommand + "` already exists.");
        }
        else{
            commandList.push(commandObject);
            await storage.setItem("storedCommands", commandList);
            msg.reply("Command `" + newCommand + "` has been successfully added!");
        }
    }
    catch(error){
        msg.reply("I'm sorry, something went wrong trying to add a new command!");
    }
}


async function removeCommand(msg){
    let commandToRemove = msg.content.split(" ")[1].toLowerCase();
    if(commandToRemove.charAt(0) != '!'){
        commandToRemove = "!" + commandToRemove;
    }

    let modifiedCommandList = commandList.filter(commandObj => commandObj.command != commandToRemove);
    commandList = modifiedCommandList;
    await storage.setItem("storedCommands", commandList);


    msg.reply("Command " + commandToRemove +  " has been removed!");
}

function getCommands(){
    return commandList;
}


module.exports = {
    checkForCommand,
    addCommand,
    removeCommand,
    getCommands
}