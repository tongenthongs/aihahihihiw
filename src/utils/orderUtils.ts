import { db } from '../lib/firebase';
import { doc, getDocs, collection, query, where, writeBatch, serverTimestamp } from 'firebase/firestore';

export const normalizeOrderStatus = (status: string): { label: string, colorClass: string, raw: string } => {
  if (!status) return { label: '⏳ BOOKING', colorClass: 'text-amber-500 bg-amber-500/10', raw: 'BOOKING' };
  
  const s = status.toUpperCase().trim();
  if (s === 'BOOKING') return { label: '⏳ BOOKING', colorClass: 'text-amber-500 bg-amber-500/10 border-amber-500/20', raw: 'BOOKING' };
  if (s === 'PROSES' || s === 'DIORDER') return { label: '⚡ PROSES', colorClass: 'text-blue-500 bg-blue-500/10 border-blue-500/20', raw: 'PROSES' };
  if (s === 'READY') return { label: '✨ READY', colorClass: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20', raw: 'READY' };
  if (s === 'LOGUL') return { label: '🔒 LOGUL', colorClass: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20', raw: 'LOGUL' };
  if (s === 'SELESAI') return { label: '✅ SELESAI', colorClass: 'text-green-500 bg-green-500/10 border-green-500/20', raw: 'SELESAI' };
  if (s === 'CANCEL' || s === 'DIBATALKAN') return { label: '❌ CANCEL', colorClass: 'text-red-500 bg-red-500/10 border-red-500/20', raw: 'CANCEL' };
  
  return { label: s, colorClass: 'text-slate-400 bg-slate-500/10 border-slate-500/20', raw: s };
};

export const updateOrderStatusGlobal = async (orderId: string, newStatus: string, orderWhatsapp?: string, orderUserId?: string) => {
  if (!orderId || !newStatus) return false;
  const statusNormalized = newStatus.toUpperCase().trim();

  try {
    let finalOrderId = orderId;
    if (finalOrderId.startsWith('#ORD-') || finalOrderId.startsWith('ORD-') || finalOrderId.startsWith('room_') || finalOrderId.startsWith('direct-')) {
      const cleanId = finalOrderId.replace(/^#/, '').replace(/^room_/, '').replace(/^direct-/, '');
      const snap = await getDocs(query(collection(db, 'orders'), where('orderId', 'in', [finalOrderId, cleanId, `#${cleanId}`])));
      if (!snap.empty) {
        finalOrderId = snap.docs[0].id;
      } else {
        const snap2 = await getDocs(query(collection(db, 'orders'), where('id', 'in', [finalOrderId, cleanId, `#${cleanId}`])));
        if (!snap2.empty) finalOrderId = snap2.docs[0].id;
      }
    }

    const batch = writeBatch(db);

    // 1. Update Order
    const orderRef = doc(db, 'orders', finalOrderId);
    batch.update(orderRef, {
      status: newStatus,
      orderStatus: newStatus,
      statusCode: statusNormalized,
      updatedAt: serverTimestamp()
    });

    // 2. Find associated Chat Room
    const chatsRef = collection(db, 'chats');
    let chatSnap = await getDocs(query(chatsRef, where('order_id', '==', finalOrderId)));
    
    if (chatSnap.empty && orderId) {
      chatSnap = await getDocs(query(chatsRef, where('activeOrderDocId', '==', finalOrderId)));
    }
    if (chatSnap.empty && orderId) {
       chatSnap = await getDocs(query(chatsRef, where('orderId', '==', finalOrderId)));
    }
    
    if (chatSnap.empty && orderUserId) {
      chatSnap = await getDocs(query(chatsRef, where('customer_id', '==', orderUserId)));
    }
    if (chatSnap.empty && orderWhatsapp) {
      chatSnap = await getDocs(query(chatsRef, where('whatsapp', '==', orderWhatsapp)));
    }

    if (!chatSnap.empty) {
      chatSnap.docs.forEach(docSnap => {
        batch.update(docSnap.ref, {
          status: statusNormalized,
          orderStatus: newStatus,
          lastStatusUpdate: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    console.error('Failed to update order status globally:', error);
    return false;
  }
};
