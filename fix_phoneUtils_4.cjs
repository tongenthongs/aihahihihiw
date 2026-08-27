const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

const oldStr = `    if (batchOperations > 0) {
      await batch.commit();
    if (batchOperations > 0) {
      await batch.commit();
      console.log(\`✅ [AUTO-CLAIM] Successfully synced \${linkedCount} orders to user \${userUid} (Phone: \${cleanPhone})\`);
    }`;

const newStr = `    if (batchOperations > 0) {
      await batch.commit();
      console.log(\`✅ [AUTO-CLAIM] Successfully synced \${linkedCount} orders to user \${userUid} (Phone: \${cleanPhone})\`);
    }`;

content = content.replace(oldStr, newStr);

fs.writeFileSync('src/utils/phoneUtils.ts', content);
