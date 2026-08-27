const fs = require('fs');
let content = fs.readFileSync('src/lib/orderRefund.ts', 'utf8');

const replacement = `
  let docId = order.firestore_id || order.docUniqueId || order.firestoreId || order.id || order.orderId;
  const displayOrderId = order.orderId || order.order_id || docId || 'ORDER';
  const itemName = order.itemName || order.serviceName || order.packageName || order.package_name || order.item_name || order.game_name || "Item Gift/Joko";

  if (!docId) {
    throw new Error('ID Dokumen pesanan tidak ditemukan');
  }

  // 1. Prepare target order reference - Resolve true Firestore ID if it's a display ID
  if (docId.startsWith('#ORD-') || docId.startsWith('ORD-') || docId.startsWith('room_') || docId.startsWith('direct-')) {
    const cleanId = docId.replace(/^#/, '').replace(/^room_/, '').replace(/^direct-/, '');
    const snap = await getDocs(query(collection(db, 'orders'), where('orderId', 'in', [docId, cleanId, \`#\${cleanId}\`])));
    if (!snap.empty) {
      docId = snap.docs[0].id;
    } else {
      const snap2 = await getDocs(query(collection(db, 'orders'), where('id', 'in', [docId, cleanId, \`#\${cleanId}\`])));
      if (!snap2.empty) docId = snap2.docs[0].id;
    }
  }

  const orderRef = doc(db, 'orders', docId);
`;

content = content.replace(/const docId = order\.firestore_id[\s\S]*?const orderRef = doc\(db, 'orders', docId\);/, replacement.trim());

fs.writeFileSync('src/lib/orderRefund.ts', content);
