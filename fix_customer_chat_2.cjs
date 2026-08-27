const fs = require('fs');
let content = fs.readFileSync('src/components/customer/CustomerChat.tsx', 'utf8');

const replacement = `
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
               const { updateDoc } = await import('firebase/firestore');
               await updateDoc(doc(db, 'chats', foundId), updatePayload);
            }
          } catch (e) {}
        }
        
        setActiveRoomId(foundId);
`;

content = content.replace(/\/\/ Fallback create new[\s\S]*?setActiveRoomId\(foundId\);/, replacement.trim());

fs.writeFileSync('src/components/customer/CustomerChat.tsx', content);
