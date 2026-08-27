const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

content = content.replace(/isClaimed: true,/g, "isClaimed: true,\n          status: data.status || 'BOOKING',\n          orderStatus: data.orderStatus || 'BOOKING',\n          statusCode: 'BOOKING',");

fs.writeFileSync('src/utils/phoneUtils.ts', content);
