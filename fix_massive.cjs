const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminTongCoinsPanel.tsx', 'utf8');
content = content.replace(/(adjustModal\?\.user\?\.name[^<]+)+/g, "adjustModal?.user?.name || adjustModal?.user?.username || 'Customer'");
fs.writeFileSync('src/components/admin/AdminTongCoinsPanel.tsx', content);
