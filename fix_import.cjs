const fs = require('fs');
let content = fs.readFileSync('src/lib/firebase.ts', 'utf8');
content = content.replace("import { getMessaging, isSupported } from 'firebase/messaging';\n", "");
content = "import { getMessaging, isSupported } from 'firebase/messaging';\n" + content;
fs.writeFileSync('src/lib/firebase.ts', content);
