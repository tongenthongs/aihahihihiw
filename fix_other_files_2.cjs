const fs = require('fs');

let gift = fs.readFileSync('src/components/admin/GiftOrdersPanel.tsx', 'utf8');
if (!gift.includes("import { updateOrderStatusGlobal")) {
  gift = gift.replace(/import \{ db \} from '\.\.\/\.\.\/lib\/firebase';/, "import { db } from '../../lib/firebase';\nimport { updateOrderStatusGlobal, normalizeOrderStatus } from '../../utils/orderUtils';");
  gift = gift.replace(/import \{ CheckCircle2, XCircle, Search, Edit2/g, "import { CheckCircle2, XCircle, Search, Edit2, ChevronDown");
  fs.writeFileSync('src/components/admin/GiftOrdersPanel.tsx', gift);
}

let joki = fs.readFileSync('src/components/admin/JokiOrdersPanel.tsx', 'utf8');
if (!joki.includes("import { updateOrderStatusGlobal")) {
  joki = joki.replace(/import \{ db \} from '\.\.\/\.\.\/lib\/firebase';/, "import { db } from '../../lib/firebase';\nimport { updateOrderStatusGlobal } from '../../utils/orderUtils';");
  joki = joki.replace(/const targetChatId = currentOrder\?\.chatId \|\| currentOrder\?\.customer_id \|\| currentOrder\?\.customerId \|\| currentOrder\?\.id \|\| currentOrderId;/g, "const targetChatId = (orderToUpdate as any)?.chatId || (orderToUpdate as any)?.customer_id || (orderToUpdate as any)?.customerId || (orderToUpdate as any)?.id || currentOrderId;");
  fs.writeFileSync('src/components/admin/JokiOrdersPanel.tsx', joki);
}

let manual = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');
manual = manual.replace(/const isSameProduct = ordPackage === selectedPackageObj\?\.name\?\.toLowerCase\(\)\.trim\(\);/g, "const isSameProduct = ordPackage === (selectedPackageObj as any)?.name?.toLowerCase().trim();");
fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', manual);

