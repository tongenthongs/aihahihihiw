const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const replacement = `
      // A. Hanya update status dokumen chat dan order terkait menggunakan helper global
      let finalOrderId = chatId;
      const cleanOrderId = chatId.replace(/^room_/, '').replace(/^direct-/, '');
      
      const { getDocs, query, collection, where } = await import('firebase/firestore');
      if (cleanOrderId.startsWith('#ORD-') || cleanOrderId.startsWith('ORD-') || cleanOrderId.startsWith('room_') || cleanOrderId.startsWith('direct-')) {
        const cleanHashId = cleanOrderId.replace(/^#/, '');
        const snap = await getDocs(query(collection(db, 'orders'), where('orderId', 'in', [cleanOrderId, cleanHashId, \`#\${cleanHashId}\`])));
        if (!snap.empty) {
          finalOrderId = snap.docs[0].id;
        } else {
          const snap2 = await getDocs(query(collection(db, 'orders'), where('id', 'in', [cleanOrderId, cleanHashId, \`#\${cleanHashId}\`])));
          if (!snap2.empty) finalOrderId = snap2.docs[0].id;
        }
      } else {
        finalOrderId = cleanOrderId;
      }

      const { updateOrderStatusGlobal } = await import('../../utils/orderUtils');
      await updateOrderStatusGlobal(finalOrderId, newStatus);
`;

content = content.replace(/\/\/ A\. Hanya update status dokumen chat dan order terkait menggunakan helper global[\s\S]*?await updateOrderStatusGlobal\(finalOrderId, newStatus\);/, replacement.trim());

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
