const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminTongCoinsPanel.tsx', 'utf8');

content = content.replace(/user\.name || user\.username/g, "user?.name || user?.username");
content = content.replace(/adjustModal\.user\.name || adjustModal\.user\.username/g, "adjustModal?.user?.name || adjustModal?.user?.username || 'Customer'");
content = content.replace(/\$\{user\.name\}/g, "${user?.name || 'Customer'}");

fs.writeFileSync('src/components/admin/AdminTongCoinsPanel.tsx', content);
