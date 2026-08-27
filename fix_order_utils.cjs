const fs = require('fs');
let content = fs.readFileSync('src/utils/orderUtils.ts', 'utf8');

content = content.replace(/\\\`\\\$\\{s\\}\\\`/g, '`${s}`');

fs.writeFileSync('src/utils/orderUtils.ts', content);
