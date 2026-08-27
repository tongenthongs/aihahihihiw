const fs = require('fs');
let content = fs.readFileSync('src/components/admin/JokiOrdersPanel.tsx', 'utf8');

content = content.replace(
  /\{formatOrderDate\(ord\.created \|\| ord\.created_at \|\| ord\.createdAt \|\| ord\.orderDate\)\}/g,
  '{formatOrderDate(ord.created || ord.created_at || (ord as any).createdAt || (ord as any).orderDate)}'
);

fs.writeFileSync('src/components/admin/JokiOrdersPanel.tsx', content);
