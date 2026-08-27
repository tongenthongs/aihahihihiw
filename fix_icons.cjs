const fs = require('fs');
let content = fs.readFileSync('public/firebase-messaging-sw.js', 'utf8');

content = content.replace(/icon: "\/favicon\.ico"/g, 'icon: "/logo192.png"');
content = content.replace(/badge: "\/favicon\.ico"/g, 'badge: "/logo192.png"');

fs.writeFileSync('public/firebase-messaging-sw.js', content);
