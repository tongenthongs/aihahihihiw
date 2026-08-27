const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

const newLookup = `      // 0. AUTO-LOOKUP & BINDING KE AKUN USER
      let manualCleanPhone = phoneInput.replace(/\\D/g, '');
      const rawPhone = manualCleanPhone;
      let standardPhone = manualCleanPhone;
      if (standardPhone.startsWith('0')) standardPhone = '62' + standardPhone.slice(1);
      if (standardPhone.startsWith('8')) standardPhone = '62' + standardPhone;

      const phoneVariations = [
        rawPhone,
        standardPhone,
        rawPhone.startsWith('62') ? '0' + rawPhone.slice(2) : rawPhone,
        rawPhone.startsWith('0') ? '62' + rawPhone.slice(1) : '62' + rawPhone,
        '+' + standardPhone
      ];
      // Hapus duplikat
      const uniquePhones = [...new Set(phoneVariations)].slice(0, 10);

      const usersRef = collection(db, "users");
      let existingUser = null;
      
      const qUsers = query(usersRef, where("whatsapp", "in", uniquePhones));
      const userSnap = await getDocs(qUsers);
      
      if (!userSnap.empty) {
        const docData = userSnap.docs[0].data();
        existingUser = { 
          uid: userSnap.docs[0].id, 
          name: docData.displayName || docData.fullName || docData.name || docData.username || 'Customer',
          ...docData 
        };
      } else {
        const qPhone = query(usersRef, where("phone", "in", uniquePhones));
        const phoneSnap = await getDocs(qPhone);
        if (!phoneSnap.empty) {
          const docData = phoneSnap.docs[0].data();
          existingUser = {
            uid: phoneSnap.docs[0].id,
            name: docData.displayName || docData.fullName || docData.name || docData.username || 'Customer',
            ...docData
          };
        } else {
           // Fallback scan all users if still not found
           const allUsersSnap = await getDocs(usersRef);
           for (const doc of allUsersSnap.docs) {
             const u = doc.data();
             const uPhone = (u.phone || u.whatsapp || u.whatsappNumber || '').replace(/\\D/g, '');
             let cleanUPhone = uPhone;
             if (cleanUPhone.startsWith('0')) cleanUPhone = '62' + cleanUPhone.slice(1);
             if (cleanUPhone.startsWith('8')) cleanUPhone = '62' + cleanUPhone;
             if (cleanUPhone === standardPhone) {
                existingUser = { 
                  uid: doc.id, 
                  name: u.displayName || u.fullName || u.name || u.username || 'Customer',
                  ...u 
                };
                break;
             }
           }
        }
      }

      // Tentukan target user info
      let targetUserId = null;
      let finalCustomerName = \`CUST-\${standardPhone.slice(-5)} - \${trimmedRobloxUser}\`;
      let isRegisteredUser = false;

      if (existingUser) {
         targetUserId = existingUser.uid;
         finalCustomerName = existingUser.name;
         isRegisteredUser = true;
      }
      
      manualCleanPhone = standardPhone;
`;

const replaceRegex = /\/\/ 0\. AUTO-LOOKUP & BINDING KE AKUN USER[\s\S]*?manualCleanPhone = standardPhone;/;

// But wait, in the file it starts with `// 0. AUTO-LOOKUP & BINDING KE AKUN USER` and ends with `isRegisteredUser = true;\n      }`
// Let's replace the whole handleSubmit chunk.

