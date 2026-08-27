const fs = require('fs');
let content = fs.readFileSync('src/utils/orderUtils.ts', 'utf8');

const replacement = `
export const updateOrderStatusGlobal = async (orderId: string, newStatus: string, orderWhatsapp?: string, orderUserId?: string) => {
  if (!orderId || !newStatus) return false;
  const statusNormalized = newStatus.toUpperCase().trim();

  try {
    let finalOrderId = orderId;
    if (finalOrderId.startsWith('#ORD-') || finalOrderId.startsWith('ORD-') || finalOrderId.startsWith('room_') || finalOrderId.startsWith('direct-')) {
      const cleanId = finalOrderId.replace(/^#/, '').replace(/^room_/, '').replace(/^direct-/, '');
      const snap = await getDocs(query(collection(db, 'orders'), where('orderId', 'in', [finalOrderId, cleanId, \`#\${cleanId}\`])));
      if (!snap.empty) {
        finalOrderId = snap.docs[0].id;
      } else {
        const snap2 = await getDocs(query(collection(db, 'orders'), where('id', 'in', [finalOrderId, cleanId, \`#\${cleanId}\`])));
        if (!snap2.empty) finalOrderId = snap2.docs[0].id;
      }
    }

    const batch = writeBatch(db);

    // 1. Update Order
    const orderRef = doc(db, 'orders', finalOrderId);
`;

content = content.replace(/export const updateOrderStatusGlobal = async \([\s\S]*?\/\/ 1\. Update Order\n\s*const orderRef = doc\(db, 'orders', orderId\);/, replacement.trim());

// We also need to fix where chatsRef queries for finalOrderId instead of orderId
content = content.replace(/order_id', '==', orderId/g, "order_id', '==', finalOrderId");
content = content.replace(/activeOrderDocId', '==', orderId/g, "activeOrderDocId', '==', finalOrderId");
content = content.replace(/orderId', '==', orderId/g, "orderId', '==', finalOrderId");

fs.writeFileSync('src/utils/orderUtils.ts', content);
