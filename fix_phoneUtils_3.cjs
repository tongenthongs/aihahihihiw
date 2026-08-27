const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

const replacement = `
export const syncOrdersOnAuth = async (userUid: string, userPhone: string): Promise<number> => {
  const cleanPhone = normalizePhone(userPhone);
  if (!cleanPhone || !userUid) return 0;
  
  try {
    const { getDoc } = await import('firebase/firestore');
    const userDoc = await getDoc(doc(db, 'users', userUid));
    let custName = 'Customer Resmi';
    if (userDoc.exists()) {
      const uData = userDoc.data();
      custName = uData.displayName || uData.name || uData.username || custName;
    }

    const ordersRef = collection(db, 'orders');
    const q = query(ordersRef, where('whatsapp', '==', cleanPhone));
    const snapshot = await getDocs(q);
    
    let linkedCount = 0;
    const batch = writeBatch(db);
    let batchOperations = 0;
    
    snapshot.docs.forEach((orderDoc) => {
      const data = orderDoc.data();
      if (!data.userId || data.userId !== userUid) {
        
        batch.update(orderDoc.ref, {
          userId: userUid,
          userUid: userUid,
          customerUid: userUid,
          customerId: userUid,
          customer_id: userUid,
          customerName: custName,
          customer_name: custName,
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

    // Also check orders where phone == cleanPhone or customer_phone == cleanPhone in case whatsapp field was missed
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
          customerName: custName,
          customer_name: custName,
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
          customerName: custName,
          customer_name: custName,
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

content = content.replace(/export const syncOrdersOnAuth = async \(userUid: string, userPhone: string\): Promise<number> => \{[\s\S]*?if \(batchOperations > 0\) \{/, replacement.trim() + '\n      await batch.commit();');

fs.writeFileSync('src/utils/phoneUtils.ts', content);
