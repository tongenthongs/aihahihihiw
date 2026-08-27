const fs = require('fs');

let gift = fs.readFileSync('src/components/admin/GiftOrdersPanel.tsx', 'utf8');
if (!gift.includes("ChevronDown,")) {
  gift = gift.replace(/import \{ db \} from '\.\.\/\.\.\/lib\/firebase';/, "import { db } from '../../lib/firebase';");
  gift = gift.replace(/MessageSquare\n\} from 'lucide-react';/, "MessageSquare,\n  ChevronDown\n} from 'lucide-react';");
  fs.writeFileSync('src/components/admin/GiftOrdersPanel.tsx', gift);
}

let joki = fs.readFileSync('src/components/admin/JokiOrdersPanel.tsx', 'utf8');
joki = joki.replace(/currentOrder\.customer_phone \|\| currentOrder\.whatsapp/g, "ordData.customer_phone || ordData.whatsapp");
joki = joki.replace(/currentOrder\.userId \|\| currentOrder\.userUid/g, "ordData.userId || ordData.userUid");
fs.writeFileSync('src/components/admin/JokiOrdersPanel.tsx', joki);
