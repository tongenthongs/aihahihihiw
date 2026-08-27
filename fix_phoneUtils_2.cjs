const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

const replacement = `
    const qPhone = query(ordersRef, where('phone', '==', cleanPhone));
    const snapPhone = await getDocs(qPhone);
    snapPhone.docs.forEach((orderDoc) => {
      const data = orderDoc.data();
      if (!data.userId || data.userId !== userUid) {
        
        batch.update(orderDoc.ref, {
          userId: userUid,
          userUid: userUid,
          customerUid: userUid,
          customerId: userUid,
          customer_id: userUid,
          whatsapp: cleanPhone,
          phone: cleanPhone,
          customer_phone: cleanPhone,
          isGuest: false,
          isRegistered: true,
          isClaimed: true,
          status: data.status || 'BOOKING',
          orderStatus: data.orderStatus || 'BOOKING',
          statusCode: 'BOOKING',
          claimedAt: serverTimestamp(),
          syncedAt: new Date().toISOString()
        });
        linkedCount++;
        batchOperations++;
      }
    });

    // Sinkronisasi Chat Room Metadata
    const chatsRef = collection(db, 'chats');
    const qChatWa = query(chatsRef, where('whatsapp', '==', cleanPhone));
    const snapChatWa = await getDocs(qChatWa);
    snapChatWa.docs.forEach((chatDoc) => {
      const data = chatDoc.data();
      if (!data.userId || data.userId !== userUid) {
        batch.update(chatDoc.ref, {
          userId: userUid,
          userUid: userUid,
          customerId: userUid,
          customer_id: userUid,
          isRegistered: true,
          isCustomerRegistered: true,
          isGuest: false,
          status: data.status || 'BOOKING',
          orderStatus: data.orderStatus || 'BOOKING'
        });
        batchOperations++;
      }
    });

    if (batchOperations > 0) {
`;

content = content.replace(/const qPhone = query\(ordersRef, where\('phone', '==', cleanPhone\)\);[\s\S]*?if \(batchOperations > 0\) \{/, replacement.trim() + '\n    if (batchOperations > 0) {');

fs.writeFileSync('src/utils/phoneUtils.ts', content);
