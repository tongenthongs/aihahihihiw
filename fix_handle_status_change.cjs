const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const replacement = `
      // A. Hanya update status dokumen chat dan order terkait menggunakan helper global
      let finalOrderId = chatId;
      const cleanOrderId = chatId.replace(/^room_/, '').replace(/^direct-/, '');
      
      const { getDocs, query, collection, where } = await import('firebase/firestore');
      if (cleanOrderId.startsWith('#ORD-') || cleanOrderId.startsWith('ORD-') || cleanOrderId.startsWith('room_') || cleanOrderId.startsWith('direct-')) {
        const snap = await getDocs(query(collection(db, 'orders'), where('orderId', 'in', [cleanOrderId, \`#\${cleanId}\`])));
        if (!snap.empty) {
          finalOrderId = snap.docs[0].id;
        } else {
          const snap2 = await getDocs(query(collection(db, 'orders'), where('id', 'in', [cleanOrderId, \`#\${cleanId}\`])));
          if (!snap2.empty) finalOrderId = snap2.docs[0].id;
        }
      } else {
        finalOrderId = cleanOrderId;
      }

      const { updateOrderStatusGlobal } = await import('../../utils/orderUtils');
      await updateOrderStatusGlobal(finalOrderId, newStatus);

      // B. Kirim pesan sistem otomatis tanpa merusak array/listener messages yang ada
`;

content = content.replace(/\/\/ A\. Hanya update status dokumen chat dan order terkait[\s\S]*?\/\/ B\. Kirim pesan sistem otomatis tanpa merusak array\/listener messages yang ada/, replacement.trim() + '\n\n      // B. Kirim pesan sistem otomatis tanpa merusak array/listener messages yang ada');

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
