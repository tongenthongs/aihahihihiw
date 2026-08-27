const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminTongCoinsPanel.tsx', 'utf8');

// The corruption started near:
// <span className="font-bold text-white text-sm">{adjustModal...
content = content.replace(/<span className="font-bold text-white text-sm">\{adjustModal\?\.user\?\.name[^<]+<\/span>/g, "<span className=\"font-bold text-white text-sm\">{adjustModal?.user?.name || adjustModal?.user?.username || 'Customer'}</span>");

fs.writeFileSync('src/components/admin/AdminTongCoinsPanel.tsx', content);
