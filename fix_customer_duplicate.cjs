const fs = require('fs');
let content = fs.readFileSync('src/components/customer/CustomerPortal.tsx', 'utf8');

const replacement = `
          const targetPkg = (cartItem.item.package_name || cartItem.item.name || '').toString().trim().toLowerCase();
          const targetItemId = (cartItem.item.id || '').toString().trim().toLowerCase();

          const activeStatuses = ['booking', 'menunggu verifikasi', 'diorder', 'proses', 'ready', 'logul', 'pending_verification'];

          const isDuplicate = snap.docs.some(docSnap => {
            const d = docSnap.data();
            if (!d) return false;
            
            const u = (d.game_username || d.robloxUsernameLower || d.robloxUsername || d.roblox_username || d.game_user_id || '').toString().trim().toLowerCase();
            const p = (d.package_name || d.packageNameLower || d.packageName || d.item_name || '').toString().trim().toLowerCase();
            const dItemId = (d.itemId || d.catalogId || '').toString().trim().toLowerCase();
            const currentStatus = (d.status || d.orderStatus || '').toString().trim().toLowerCase();

            const isSameUser = (u === targetUser);
            const isSameProduct = (p === targetPkg) || (Boolean(targetItemId) && (dItemId === targetItemId || targetItemId.includes(dItemId)));
            const isActive = activeStatuses.includes(currentStatus);
            
            return isSameUser && isSameProduct && isActive;
          });

          if (isDuplicate) {
            alert("Kamu masih memiliki pesanan aktif untuk item ini pada akun Roblox tersebut. Selesaikan pesanan sebelumnya atau pilih item lain.");
            setIsSubmitting(false);
`;

content = content.replace(/const targetPkg = \(cartItem\.item\.package_name[\s\S]*?setIsSubmitting\(false\);/, replacement.trim());

fs.writeFileSync('src/components/customer/CustomerPortal.tsx', content);
