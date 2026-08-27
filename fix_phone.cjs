const fs = require('fs');
let content = fs.readFileSync('src/utils/phoneUtils.ts', 'utf8');

const updateLogic = `        batch.update(orderDoc.ref, {
          userId: userUid,
          userUid: userUid,
          customerUid: userUid,
          customerId: userUid,
          customer_id: userUid,
          whatsapp: cleanPhone,
          phone: cleanPhone,
          customer_phone: cleanPhone,
          isGuest: false,
          isRegistered: true,
          isClaimed: true,
          claimedAt: serverTimestamp(),
          syncedAt: new Date().toISOString()
        });`;

content = content.replace(/batch\.update\(orderDoc\.ref, \{[\s\S]*?syncedAt: new Date\(\)\.toISOString\(\)\n\s*\}\);/g, updateLogic);

fs.writeFileSync('src/utils/phoneUtils.ts', content);
