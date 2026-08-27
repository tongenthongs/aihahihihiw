const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

// Replace room creation
content = content.replace(/let roomId = targetUserId \? \`room_\$\{targetUserId\}\` : \`room_wa_\$\{manualCleanPhone\}\`;/, "let roomId = `chat_${manualCleanPhone}`;");

// also when creating a room:
// Simpan/Update dokumen chats/{chatId} dengan membawa whatsapp: cleanPhone, userId: null, status: "BOOKING", dan activeOrder: orderPayload.
content = content.replace(/await setDoc\(doc\(db, 'chats', roomId\), \{/g, `await setDoc(doc(db, 'chats', roomId), {\n          whatsapp: manualCleanPhone,\n          userId: targetUserId || null,\n          status: "BOOKING",\n          orderStatus: "BOOKING",\n          activeOrder: newOrderPayload,`);

fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', content);
