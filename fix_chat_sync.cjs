const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

const newChatSync = `      // 💬 3. INISIALISASI ATAU SINKRONKAN ROOM CHAT
      let roomId = targetUserId ? \`room_\${targetUserId}\` : \`room_wa_\${manualCleanPhone}\`;
      try {
        const chatsRef = collection(db, 'chats');
        let existingChatId = null;
        
        if (targetUserId) {
          const qChatId = query(chatsRef, where("customer_id", "==", targetUserId));
          const chatSnap = await getDocs(qChatId);
          if (!chatSnap.empty) existingChatId = chatSnap.docs[0].id;
          else {
             const qChatUid = query(chatsRef, where("customerId", "==", targetUserId));
             const chatSnap2 = await getDocs(qChatUid);
             if (!chatSnap2.empty) existingChatId = chatSnap2.docs[0].id;
          }
        }
        
        if (!existingChatId) {
          const qChatWa = query(chatsRef, where("whatsapp", "in", uniquePhones));
          const chatWaSnap = await getDocs(qChatWa);
          if (!chatWaSnap.empty) existingChatId = chatWaSnap.docs[0].id;
          else {
             const qChatWa2 = query(chatsRef, where("customerPhone", "in", uniquePhones));
             const chatWaSnap2 = await getDocs(qChatWa2);
             if (!chatWaSnap2.empty) existingChatId = chatWaSnap2.docs[0].id;
          }
        }

        if (existingChatId) {
           roomId = existingChatId;
        }

        const chatRoomRef = doc(db, 'chats', roomId);`;

const oldChatSyncRegex = /\/\/ 💬 3\. INISIALISASI ATAU SINKRONKAN ROOM CHAT\s+const roomId = targetUserId \? `room_\$\{targetUserId\}` : `room_wa_\$\{manualCleanPhone\}`;\s+try \{\s+const chatRoomRef = doc\(db, 'chats', roomId\);/m;

content = content.replace(oldChatSyncRegex, newChatSync);
fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', content);
