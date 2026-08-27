const fs = require('fs');
let content = fs.readFileSync('src/components/customer/CustomerChat.tsx', 'utf8');

// replace dynamic imports in resolveChatRoom
const resolveFunc = `
    const resolveChatRoom = async () => {
      try {
        const cleanPhone = normalizePhone(currentUser?.phone || (currentUser as any)?.whatsapp || (currentUser as any)?.whatsappNumber);
        
        let foundId = null;
        
        // 1. Dokumen chats/chat_\${cleanPhone} (Room dari WA)
        if (cleanPhone) {
          const docWA = await getDoc(doc(db, 'chats', \`chat_\${cleanPhone}\`));
          if (docWA.exists()) foundId = \`chat_\${cleanPhone}\`;
        }
        
        // 2. Dokumen chats/room_\${currentUser.id} (Legacy)
        if (!foundId) {
          const docLegacy = await getDoc(doc(db, 'chats', \`room_\${currentUser.id}\`));
          if (docLegacy.exists()) foundId = \`room_\${currentUser.id}\`;
        }
        
        // 3. Dokumen chats/chat_\${currentUser.id} (UID based)
        if (!foundId) {
          const docUid = await getDoc(doc(db, 'chats', \`chat_\${currentUser.id}\`));
          if (docUid.exists()) foundId = \`chat_\${currentUser.id}\`;
        }
        
        // 4. Query based
        if (!foundId) {
          const chatsRef = collection(db, 'chats');
          if (cleanPhone) {
             const qPhone = query(chatsRef, where('whatsapp', '==', cleanPhone));
             const sPhone = await getDocs(qPhone);
             if (!sPhone.empty) foundId = sPhone.docs[0].id;
          }
          if (!foundId) {
             const qUid = query(chatsRef, where('userId', '==', currentUser.id));
             const sUid = await getDocs(qUid);
             if (!sUid.empty) foundId = sUid.docs[0].id;
          }
        }
        
        // Fallback create new
        if (!foundId) {
          foundId = cleanPhone ? \`chat_\${cleanPhone}\` : \`room_\${currentUser.id}\`;
        } else {
          // Update metadata jika room sudah ada
          try {
            const chatSnap = await getDoc(doc(db, 'chats', foundId));
            if (chatSnap.exists()) {
               const chatData = chatSnap.data();
               const updatePayload: any = {
                  userId: currentUser.id,
                  userUid: currentUser.id,
                  customerName: currentUser.displayName || currentUser.name || currentUser.username,
                  isCustomerRegistered: true,
                  isRegistered: true
               };
               if (chatData.status === 'BOOKING' || chatData.orderStatus === 'BOOKING') {
                  updatePayload.status = chatData.status || 'BOOKING';
                  updatePayload.orderStatus = chatData.orderStatus || 'BOOKING';
               }
               await updateDoc(doc(db, 'chats', foundId), updatePayload);
            }
          } catch (e) {}
        }
        
        setActiveRoomId(foundId);
      } catch (err) {
        console.error("Error resolving chat room:", err);
        setActiveRoomId(\`room_\${currentUser?.id}\`);
      }
    };
`;

content = content.replace(/const resolveChatRoom = async \(\) => \{[\s\S]*?console\.error\("Error resolving chat room:", err\);\s*setActiveRoomId\(\`room_\$\{currentUser\?\.id\}\`\);\s*\}\s*\};\s*/, resolveFunc.trim() + '\n    ');

// add import for normalizePhone
content = content.replace(/import \{ db, auth \} from '\.\.\/\.\.\/lib\/firebase';/, "import { db, auth } from '../../lib/firebase';\nimport { normalizePhone } from '../../utils/phoneUtils';");

fs.writeFileSync('src/components/customer/CustomerChat.tsx', content);
