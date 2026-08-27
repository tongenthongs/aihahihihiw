const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

const targetStr = `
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
`;

const replaceStr = targetStr + `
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
`;

content = content.replace(targetStr, replaceStr);

fs.writeFileSync('src/utils/phoneUtils.ts', content);
