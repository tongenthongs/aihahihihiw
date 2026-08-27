const fs = require('fs');
let content = fs.readFileSync('public/firebase-messaging-sw.js', 'utf8');

content = content.replace("tag: chatId ? \\`chat-\\${chatId}\\` : 'general-notification',", "tag: chatId ? `chat-${chatId}` : 'general-notification',");

fs.writeFileSync('public/firebase-messaging-sw.js', content);
