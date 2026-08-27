import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { normalizePhone } from './src/utils/phoneUtils'; // Assuming it exists

if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

function myNormalizePhone(p: string) {
  let clean = p.replace(/\D/g, '');
  if (clean.startsWith('0')) clean = '62' + clean.slice(1);
  if (clean.startsWith('8')) clean = '62' + clean;
  return clean;
}

async function runSync() {
  console.log("Starting bulk background sync for manual WA orders...");
  const usersRef = db.collection("users");
  const usersSnap = await usersRef.get();
  
  const userByPhoneMap = new Map();
  usersSnap.forEach(doc => {
    const data = doc.data();
    const phone = myNormalizePhone(data.whatsapp || data.phone || data.whatsappNumber || data.customer_phone || '');
    if (phone) {
      userByPhoneMap.set(phone, {
        uid: doc.id,
        displayName: data.displayName || data.name || data.fullName || data.username || 'Customer Resmi',
        email: data.email
      });
    }
  });
  
  console.log(`Loaded ${userByPhoneMap.size} users with valid phones.`);
  
  const ordersRef = db.collection("orders");
  const ordersSnap = await ordersRef.get();
  
  let matchCount = 0;
  const batch = db.batch();
  
  ordersSnap.forEach(doc => {
    const data = doc.data();
    if (!data.userId || data.isManualWA === true || data.customerName === 'Customer') {
      const orderPhone = myNormalizePhone(data.whatsapp || data.phone || data.customerPhone || '');
      if (orderPhone && userByPhoneMap.has(orderPhone)) {
        const matchedUser = userByPhoneMap.get(orderPhone);
        
        // Skip if already matching perfectly
        if (data.userId !== matchedUser.uid) {
           batch.update(doc.ref, {
             userId: matchedUser.uid,
             customerUid: matchedUser.uid,
             customerId: matchedUser.uid,
             customer_id: matchedUser.uid,
             userUid: matchedUser.uid,
             customerName: matchedUser.displayName,
             displayName: matchedUser.displayName,
             isRegistered: true,
             isClaimed: true,
             claimedAt: FieldValue.serverTimestamp(),
             updatedAt: FieldValue.serverTimestamp()
           });
           matchCount++;
           console.log(`Linking order ${doc.id} to user ${matchedUser.displayName} (${orderPhone})`);
        }
      }
    }
  });
  
  if (matchCount > 0) {
    console.log(`Committing ${matchCount} updates...`);
    await batch.commit();
    console.log("Bulk sync completed successfully.");
  } else {
    console.log("No orders needed syncing.");
  }
}

runSync().catch(console.error);
