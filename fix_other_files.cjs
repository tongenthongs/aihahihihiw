const fs = require('fs');

// GiftOrdersPanel
let gift = fs.readFileSync('src/components/admin/GiftOrdersPanel.tsx', 'utf8');
if (!gift.includes("import { updateOrderStatusGlobal, normalizeOrderStatus }")) {
  gift = gift.replace(/import \{ CheckCircle2, XCircle, Search, Edit2 \}/, "import { CheckCircle2, XCircle, Search, Edit2, ChevronDown }");
  gift = gift.replace(/import \{ db, getSafeTimestamp \} from '\.\.\/\.\.\/lib\/firebase';/, "import { db, getSafeTimestamp } from '../../lib/firebase';\nimport { updateOrderStatusGlobal, normalizeOrderStatus } from '../../utils/orderUtils';");
  fs.writeFileSync('src/components/admin/GiftOrdersPanel.tsx', gift);
}

// JokiOrdersPanel
let joki = fs.readFileSync('src/components/admin/JokiOrdersPanel.tsx', 'utf8');
if (!joki.includes("import { updateOrderStatusGlobal }")) {
  joki = joki.replace(/import \{ db, getSafeTimestamp \} from '\.\.\/\.\.\/lib\/firebase';/, "import { db, getSafeTimestamp } from '../../lib/firebase';\nimport { updateOrderStatusGlobal } from '../../utils/orderUtils';");
  // Fix currentOrder issue
  joki = joki.replace(/const targetChatId = currentOrder\?\.chatId \|\| currentOrder\?\.customer_id \|\| currentOrder\?\.customerId \|\| currentOrder\?\.id \|\| currentOrderId;/g, "const targetChatId = (orderToUpdate as any)?.chatId || (orderToUpdate as any)?.customer_id || (orderToUpdate as any)?.customerId || (orderToUpdate as any)?.id || currentOrderId;");
  fs.writeFileSync('src/components/admin/JokiOrdersPanel.tsx', joki);
}

// ManualWAOrderModal
let manual = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');
manual = manual.replace(/ordPackage === selectedPackageObj\?\.name\?\.toLowerCase\(\)\.trim\(\)/g, "ordPackage === (selectedPackageObj as any)?.name?.toLowerCase().trim()");
fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', manual);

// CustomerPortal
let cust = fs.readFileSync('src/components/customer/CustomerPortal.tsx', 'utf8');
cust = cust.replace(/cartItem\.item\.name \|\|/g, "(cartItem.item as any).name ||");
fs.writeFileSync('src/components/customer/CustomerPortal.tsx', cust);

