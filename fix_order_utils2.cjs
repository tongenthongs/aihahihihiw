const fs = require('fs');
let content = fs.readFileSync('src/utils/orderUtils.ts', 'utf8');

content = content.replace("return { label: `\\`\\${s}\\``", "return { label: s");
content = content.replace("return { label: \\`\\${s}\\`,", "return { label: s,");

fs.writeFileSync('src/utils/orderUtils.ts', content);
