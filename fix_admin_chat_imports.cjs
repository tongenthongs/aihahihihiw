const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminChat.tsx', 'utf8');

if (!content.includes('normalizeOrderStatus')) {
  content = content.replace(/import \{ resolveCustomerName \} from '\.\.\/\.\.\/utils\/customerNameUtils';/, "import { resolveCustomerName } from '../../utils/customerNameUtils';\nimport { normalizeOrderStatus } from '../../utils/orderUtils';");
}

fs.writeFileSync('src/components/admin/AdminChat.tsx', content);
