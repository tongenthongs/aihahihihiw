const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

const replacement = `
      const activeStatuses = ['booking', 'menunggu verifikasi', 'diorder', 'proses', 'ready', 'logul', 'pending_verification'];
      const duplicateActive = allOrdersSnap.docs.find(d => {
        const ord = d.data();
        const ordUser = (ord.robloxUsername || ord.roblox_username || ord.game_username || ord.targetUsername || ord.username || '').toLowerCase().trim();
        const ordPackage = (ord.package_name || ord.packageName || ord.item_name || '').toLowerCase().trim();
        const ordStatus = (ord.status || ord.orderStatus || '').trim().toLowerCase();
        
        const isSameUser = ordUser === cleanRobloxTarget;
        const isSameProduct = ordPackage === selectedPackageObj?.name?.toLowerCase().trim();
        const isActive = activeStatuses.includes(ordStatus);
        
        return isSameUser && isSameProduct && isActive;
      });

      if (duplicateActive) {
        throw new Error("Akun Roblox ini sedang memiliki pesanan aktif yang belum selesai untuk item tersebut!");
      }
`;

content = content.replace(/const duplicateActive = allOrdersSnap\.docs\.find[\s\S]*?Akun Roblox ini sedang memiliki pesanan aktif yang belum selesai!"\);\n      \}/, replacement.trim());

fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', content);
