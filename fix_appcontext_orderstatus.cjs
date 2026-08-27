const fs = require('fs');
let content = fs.readFileSync('src/context/AppContext.tsx', 'utf8');

const replacement = `
  const updateOrderStatus = async (orderId: string, status: OrderStatus, workerId?: string, workerName?: string) => {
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

      await updateOrderStatusGlobal(finalOrderId, status);
      
      if (workerId !== undefined || workerName !== undefined) {
        try {
          await updateDoc(doc(db, 'orders', finalOrderId), {
            ...(workerId !== undefined && { worker_id: workerId }),
            ...(workerName !== undefined && { worker_name: workerName }),
            updated: new Date().toISOString()
          });
        } catch (e) {
          // Ignore if doc doesn't exist
        }
      }

      // Auto-release Cloud instance jika order SELESAI atau BATAL
      if (['SELESAI', 'BATAL', 'BATAL_TOLAK', 'CANCEL'].includes(status)) {
        try {
          const cloudQuery = query(collection(db, 'clouds'), where('assignedOrderId', 'in', [orderId, finalOrderId]));
`;

content = content.replace(/const updateOrderStatus = async \([\s\S]*?const cloudQuery = query\(collection\(db, 'clouds'\), where\('assignedOrderId', '==', orderId\)\);/, replacement.trim());

fs.writeFileSync('src/context/AppContext.tsx', content);
