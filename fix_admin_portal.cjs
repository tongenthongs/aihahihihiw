const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

// 1. Import runAdminAutoLinkSync
if (!content.includes('runAdminAutoLinkSync')) {
  content = content.replace(/import \{ normalizePhone, syncGuestOrdersToUser \} from '\.\.\/\.\.\/utils\/phoneUtils';/, "import { normalizePhone, syncGuestOrdersToUser, runAdminAutoLinkSync } from '../../utils/phoneUtils';");
  if (!content.includes('runAdminAutoLinkSync')) {
     content = content.replace(/import \{ db, getSafeTimestamp, /g, "import { runAdminAutoLinkSync } from '../../utils/phoneUtils';\nimport { db, getSafeTimestamp, ");
  }
}

// 2. Add state for sync
if (!content.includes('isSyncingOrders')) {
  content = content.replace(/const \[isManualWAOrderModalOpen, setIsManualWAOrderModalOpen\] = useState<boolean>\(false\);/, 
  `const [isManualWAOrderModalOpen, setIsManualWAOrderModalOpen] = useState<boolean>(false);\n  const [isSyncingOrders, setIsSyncingOrders] = useState<boolean>(false);`);
}

// 3. Add handleSync function
if (!content.includes('handleSyncUnclaimedOrders')) {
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
  content = content.replace(/const toggleSidebar = \(\) => \{/g, handler + '\n  const toggleSidebar = () => {');
}

// 4. Add Button in sidebar below Input Order WA
const syncButton = `
                <button
                  onClick={handleSyncUnclaimedOrders}
                  disabled={isSyncingOrders}
                  title="Sinkronisasi Orderan Manual ke User Web"
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30 shadow-sm disabled:opacity-50"
                >
                  <RefreshCw className={\`w-4 h-4 shrink-0 text-amber-400 \${isSyncingOrders ? 'animate-spin' : ''}\`} />
                  {!isSidebarCollapsed && <span>{isSyncingOrders ? 'Syncing...' : 'Sync Order WA'}</span>}
                </button>
`;

content = content.replace(/(<button\s+onClick=\{\(\) => setIsManualWAOrderModalOpen\(true\)\}[\s\S]*?<\/button>)/, `$1\n${syncButton}`);

// 5. Add button to mobile header
const mobileSyncBtn = `
            <button
              type="button"
              onClick={handleSyncUnclaimedOrders}
              disabled={isSyncingOrders}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-lg shadow-amber-950/40 transition-all active:scale-95 whitespace-nowrap"
              title="Sync & Link Unclaimed Orders"
            >
              <RefreshCw className={\`w-3.5 h-3.5 \${isSyncingOrders ? 'animate-spin' : ''}\`} />
              <span className="hidden sm:inline">Sync Order</span>
            </button>
`;
content = content.replace(/(<button\s+type="button"\s+onClick=\{\(\) => setIsManualWAOrderModalOpen\(true\)\}[\s\S]*?<\/button>)/, `${mobileSyncBtn}\n            $1`);

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
