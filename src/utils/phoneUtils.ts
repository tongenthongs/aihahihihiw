import { collection, getDocs, doc, writeBatch, serverTimestamp, query, where, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

/**
 * Standardize and normalize phone number to WhatsApp international standard:
 * - 0812... -> 62812...
 * - 812...  -> 62812...
 * - +628... -> 628...
 * Removes all non-digit characters.
 */
export const normalizePhone = (phone: string | number | undefined | null): string => {
  if (!phone) return '';
  let cleaned = phone.toString().replace(/\D/g, ''); // Hapus semua karakter non-angka
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
};

/**
 * Formats normalized number for local human display (e.g. 6281234 -> 081234)
 */
export const formatPhoneDisplay = (phone: string | number | undefined | null): string => {
  const norm = normalizePhone(phone);
  if (!norm) return '-';
  if (norm.startsWith('62')) {
    return '0' + norm.slice(2);
  }
  return norm;
};

/**
 * Auto-claims manual WA / guest orders when a customer registers or logs in with their phone number.
 * Updates order documents in batch to bind userUid & customerUid so they instantly appear in customer order history.
 */
export const syncOrdersOnAuth = async (userUid: string, userPhone: string): Promise<number> => {
  const cleanPhone = normalizePhone(userPhone);
  if (!cleanPhone || !userUid) return 0;
  
  try {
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
      await batch.commit();
      console.log(`✅ [AUTO-CLAIM] Successfully synced ${linkedCount} orders to user ${userUid} (Phone: ${cleanPhone})`);
    }

    return linkedCount;
  } catch (err) {
    console.error('Error in syncOrdersOnAuth:', err);
    return 0;
  }
};

/**
 * Backward-compatible wrapper for syncOrdersOnAuth
 */
export const syncGuestOrdersToUser = async (userId: string, phoneOrWhatsapp: string): Promise<number> => {
  return syncOrdersOnAuth(userId, phoneOrWhatsapp);
};


export const runAdminAutoLinkSync = async (): Promise<{ linked: number, errors: number, totalChecked: number }> => {
  try {
    const usersRef = collection(db, 'users');
    const usersSnap = await getDocs(usersRef);
    const userByPhoneMap = new Map();
    
    usersSnap.forEach(doc => {
      const data = doc.data();
      const phone = normalizePhone(data.whatsapp || data.phone || data.whatsappNumber || data.customer_phone || '');
      if (phone) {
        userByPhoneMap.set(phone, {
          uid: doc.id,
          displayName: data.displayName || data.name || data.fullName || data.username || 'Customer Resmi',
          email: data.email
        });
      }
    });

    const ordersRef = collection(db, 'orders');
    const ordersSnap = await getDocs(ordersRef);
    
    let linked = 0;
    let errors = 0;
    let totalChecked = 0;
    
    // Chunking per 400 documents
    let currentBatch = writeBatch(db);
    let batchCount = 0;
    
    for (const orderDoc of ordersSnap.docs) {
      const data = orderDoc.data();
      totalChecked++;
      
      if (!data.userId || data.isManualWA === true || data.customerName === 'Customer') {
        const orderPhone = normalizePhone(data.whatsapp || data.phone || data.customer_phone || data.customerPhone || '');
        if (orderPhone && userByPhoneMap.has(orderPhone)) {
          const matchedUser = userByPhoneMap.get(orderPhone);
          
          if (data.userId !== matchedUser.uid) {
            currentBatch.update(orderDoc.ref, {
               userId: matchedUser.uid,
               userUid: matchedUser.uid,
               customerUid: matchedUser.uid,
               customerId: matchedUser.uid,
               customer_id: matchedUser.uid,
               customerName: matchedUser.displayName,
               displayName: matchedUser.displayName,
               isRegistered: true,
               isClaimed: true,
          status: data.status || 'BOOKING',
          orderStatus: data.orderStatus || 'BOOKING',
          statusCode: 'BOOKING',
               claimedAt: serverTimestamp(),
               updatedAt: serverTimestamp(),
               syncedAt: new Date().toISOString()
            });
            linked++;
            batchCount++;

            // Sync chat room juga
            const qChatAdmin = query(collection(db, 'chats'), where('whatsapp', '==', orderPhone));
            const chatSnapAdmin = await getDocs(qChatAdmin);
            chatSnapAdmin.docs.forEach(cDoc => {
               if (!cDoc.data().userId || cDoc.data().userId !== matchedUser.uid) {
                 currentBatch.update(cDoc.ref, {
                   userId: matchedUser.uid,
                   userUid: matchedUser.uid,
                   customerId: matchedUser.uid,
                   customer_id: matchedUser.uid,
                   customerName: matchedUser.displayName,
                   isRegistered: true,
                   isCustomerRegistered: true,
                   status: cDoc.data().status || 'BOOKING',
                   orderStatus: cDoc.data().orderStatus || 'BOOKING'
                 });
                 batchCount++;
               }
            });
            
            if (batchCount >= 400) {
               await currentBatch.commit();
               currentBatch = writeBatch(db);
               batchCount = 0;
            }
          }
        }
      }
    }
    
    if (batchCount > 0) {
       await currentBatch.commit();
    }
    
    return { linked, errors, totalChecked };
  } catch (err) {
    console.error("Admin auto link sync error:", err);
    return { linked: 0, errors: 1, totalChecked: 0 };
  }
};
