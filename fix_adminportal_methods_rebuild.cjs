const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const newMethods = `
  const handleStatusChange = async (orderId: string, newStatus: string) => {
    if (!orderId) return;
    try {
      const { updateOrderStatusGlobal } = await import('../../utils/orderUtils');
      await updateOrderStatusGlobal(orderId, newStatus);
      
      const cleanOrderId = orderId.replace(/^room_/, '').replace(/^direct-/, '');
      const { db } = await import('../../lib/firebase');
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      const messagesRef = collection(db, 'chats', orderId.startsWith('room_') ? orderId : (orderId.startsWith('direct-') ? orderId : \`room_\${cleanOrderId}\`), 'messages');
      await addDoc(messagesRef, {
        text: \`📑 [STATUS UPDATE] Status pesanan telah diperbarui menjadi: \${newStatus}\`,
        message: \`📑 [STATUS UPDATE] Status pesanan telah diperbarui menjadi: \${newStatus}\`,
        sender: 'system',
        senderType: 'system',
        senderRole: 'system',
        sender_role: 'system',
        senderName: 'System',
        sender_name: 'System',
        createdAt: serverTimestamp(),
        timestamp: serverTimestamp(),
        isSystem: true,
        type: 'status_update'
      }).catch(() => {});
    } catch (err) {
      console.error("Gagal update status:", err);
    }
  };

  const handleOrderStatusChange = async (firestoreDocId: string, newStatus: string) => {
    if (!firestoreDocId) return;
    try {
      const { updateOrderStatusGlobal } = await import('../../utils/orderUtils');
      await updateOrderStatusGlobal(firestoreDocId, newStatus);
    } catch (err) {
      console.error("Gagal update status order:", err);
    }
  };

  const handleVerifyPayment = async (orderId: string, currentOrder: any) => {
    if (!orderId) return;
    try {
      const { updateOrderStatusGlobal } = await import('../../utils/orderUtils');
      await updateOrderStatusGlobal(orderId, 'BOOKING');
      
      const cleanOrderId = orderId.replace(/^room_/, '').replace(/^direct-/, '');
      const { db } = await import('../../lib/firebase');
      const { doc, setDoc, updateDoc, collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      const orderRef = doc(db, 'orders', cleanOrderId);
      await setDoc(orderRef, {
        isPaymentVerified: true,
        paymentStatus: 'VERIFIED',
        verifiedAt: new Date().toISOString()
      }, { merge: true }).catch(() => {});
      
      const targetChatId = currentOrder?.chatId || currentOrder?.customer_id || currentOrder?.customerId || currentOrder?.id || orderId;
      if (targetChatId) {
        const cleanChatId = targetChatId.startsWith('room_') || targetChatId.startsWith('guest_') ? targetChatId : \`room_\${targetChatId}\`;
        await setDoc(doc(db, 'chats', cleanChatId), {
          isPaymentVerified: true,
          paymentStatus: 'PAID'
        }, { merge: true }).catch(() => {});
        
        await addDoc(collection(db, 'chats', cleanChatId, 'messages'), {
          text: \`✅ Pembayaran berhasil diverifikasi! Pesanan grup Anda telah masuk antrean [BOOKING]. Mohon tunggu proses pengerjaan oleh tim Entong Store.\`,
          senderId: 'system',
          type: 'status_update',
          createdAt: serverTimestamp()
        }).catch(() => {});
      }
    } catch (err) {
      console.error("Payment Verification Failed:", err);
    }
  };
`;

content = content.replace(/\/\/ HANDLER OPTIMISTIC UPDATE UNTUK DROPDOWN TABEL DATABASE ORDERAN JOKO[\s\S]*?console\.error\("Payment Verification Failed:", err\);\n\s*\}\n\s*\};/, newMethods.trim());

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
