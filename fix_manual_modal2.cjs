const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

const replacement = `
      const summaryString = selectedItems.length === 1 
        ? selectedItems[0].option.name 
        : selectedItems.map(i => \`\${i.option.name} (x\${i.qty})\`).join(', ');

      const summaryStringWithPrice = selectedItems.length === 1
        ? \`\${selectedItems[0].option.name} - Rp \${selectedItems[0].option.price.toLocaleString('id-ID')}\`
        : selectedItems.map(i => \`\${i.option.name} (x\${i.qty})\`).join(', ');

      const activeStatuses = ['booking', 'menunggu verifikasi', 'diorder', 'proses', 'ready', 'logul', 'pending_verification'];
`;

content = content.replace(/const activeStatuses = \['booking', 'menunggu verifikasi', 'diorder', 'proses', 'ready', 'logul', 'pending_verification'\];/, replacement.trim());
content = content.replace(/const summaryString = selectedItems\.length === 1[\s\S]*?const summaryStringWithPrice = selectedItems\.length === 1[\s\S]*?\n\n/m, "\n\n");

fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', content);
