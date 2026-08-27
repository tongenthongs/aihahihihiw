const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(
  /import \* as admin from "firebase-admin";/,
  `import { initializeApp, getApps } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';`
);

content = content.replace(/\(admin as any\)\.apps\.length === 0/g, 'getApps().length === 0');
content = content.replace(/\!\(admin as any\)\.apps\.length/g, 'getApps().length === 0');
content = content.replace(/admin\.initializeApp\(\);/g, 'initializeApp();');
content = content.replace(/\(admin as any\)\.messaging\(\)\.sendMulticast\(/g, 'getMessaging().sendEachForMulticast(');

fs.writeFileSync('server.ts', content);
