const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const handler = `
  const handleSyncUnclaimedOrders = async () => {
    if (isSyncingOrders) return;
    setIsSyncingOrders(true);
    try {
      alert("Memulai sinkronisasi orderan yang belum terhubung...");
      const result = await runAdminAutoLinkSync();
      alert(\`Sinkronisasi selesai!\\nBerhasil terhubung: \${result.linked}\\nTotal Diperiksa: \${result.totalChecked}\`);
    } catch (err) {
      alert("Gagal sinkronisasi");
    } finally {
      setIsSyncingOrders(false);
    }
  };
`;
// find the first useEffect
content = content.replace(/useEffect\(\(\) => \{/, handler + '\n  useEffect(() => {');

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
