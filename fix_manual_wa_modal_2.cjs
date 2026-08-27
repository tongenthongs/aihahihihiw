const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

content = content.replace(/await setDoc\(chatRoomRef, \{/g, `await setDoc(chatRoomRef, {\n          userId: targetUserId || null,\n          userUid: targetUserId || null,\n          isRegistered: isRegisteredUser,\n          isCustomerRegistered: isRegisteredUser,`);

fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', content);
