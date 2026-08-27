const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const replacement = `
    let targetDocHashId = targetOrder?.docUniqueId || targetOrder?.id || cleanOrderId;

    if (targetDocHashId.startsWith('#ORD-') || targetDocHashId.startsWith('ORD-') || targetDocHashId.startsWith('room_') || targetDocHashId.startsWith('direct-')) {
      try {
        const { db, getDocs, collection, query, where } = await import('../../lib/firebase');
        const cleanId = targetDocHashId.replace(/^#/, '').replace(/^room_/, '').replace(/^direct-/, '');
        const snap = await getDocs(query(collection(db, 'orders'), where('orderId', 'in', [targetDocHashId, cleanId, \`#\${cleanId}\`])));
        if (!snap.empty) {
          targetDocHashId = snap.docs[0].id;
        } else {
          const snap2 = await getDocs(query(collection(db, 'orders'), where('id', 'in', [targetDocHashId, cleanId, \`#\${cleanId}\`])));
          if (!snap2.empty) targetDocHashId = snap2.docs[0].id;
        }
      } catch(e) {}
    }

    const isCancel = newStatus === 'BATAL' || newStatus === 'CANCEL' || newStatus.toLowerCase() === 'cancel';
`;

content = content.replace(/const targetDocHashId = targetOrder\?\.docUniqueId[\s\S]*?const isCancel = newStatus === 'BATAL'/, replacement.trim());

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
