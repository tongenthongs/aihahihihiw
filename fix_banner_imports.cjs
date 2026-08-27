const fs = require('fs');
let content = fs.readFileSync('src/components/common/WebPushNotificationBanner.tsx', 'utf8');

content = content.replace(/useAppContext/g, 'useApp');
content = content.replace(/import\.meta\.env/g, '(import.meta as any).env');

fs.writeFileSync('src/components/common/WebPushNotificationBanner.tsx', content);
