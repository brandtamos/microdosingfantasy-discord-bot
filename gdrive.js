const { AttachmentBuilder} = require('discord.js');
const { google } = require('googleapis');
const path = require('path');
require('dotenv').config();

// Initialize Google Drive API
const auth = new google.auth.GoogleAuth({
    keyFile: './googledrivecredentials.json',
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
});
const drive = google.drive({ version: 'v3', auth });

const FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;

async function testConnection() {
    try {
        const res = await drive.files.list({ pageSize: 1 });
        console.log("Connection successful! Found files:", res.data.files.length);
    } catch (err) {
        console.error("Connection failed. Real error:", err.message);
    }
}
testConnection();

async function getRandomImage(msg){
    try {
        // 1. Fetch all files in the folder
        const res = await drive.files.list({
            q: `'${FOLDER_ID}' in parents and mimeType contains 'image/'`,
            fields: 'files(id, name)',
        });

        const files = res.data.files;

        if (!files || files.length === 0) {
            return msg.reply('The creatures are being elusive at this time.');
        }

        // 2. Pick a random file
        const randomFile = files[Math.floor(Math.random() * files.length)];

        // 3. Download the file content
        const imageRes = await drive.files.get(
            { fileId: randomFile.id, alt: 'media' },
            { responseType: 'arraybuffer' }
        );

        // 4. Send to Discord
        const attachment = new AttachmentBuilder(Buffer.from(imageRes.data), { name: randomFile.name });
        await msg.channel.send({ files: [attachment] });

    } catch (error) {
        console.error('Drive Error:', error);
        msg.reply('The creatures are being elusive at this time.');
    }
}

module.exports = {
    getRandomImage
}