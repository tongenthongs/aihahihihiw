const fs = require('fs');
let content = fs.readFileSync('src/components/admin/JokiOrdersPanel.tsx', 'utf8');

// Add import
if (!content.includes('updateOrderStatusGlobal')) {
  content = content.replace(/import \{ purgeAllBotAndDummyOrders, isJunkBotOrder, executeCancelOrderWithAutoRefund \} from '\.\.\/\.\.\/lib\/orderRefund';/, "import { purgeAllBotAndDummyOrders, isJunkBotOrder, executeCancelOrderWithAutoRefund } from '../../lib/orderRefund';\nimport { updateOrderStatusGlobal, normalizeOrderStatus } from '../../utils/orderUtils';");
}

const updateReplacement = `
      await updateOrderStatusGlobal(orderId, firestoreStatus, currentOrder.customer_phone || currentOrder.whatsapp || '', currentOrder.userId || currentOrder.userUid || '');
`;

content = content.replace(/await setDoc\(doc\(db, 'orders', orderId\), updatePayload, \{ merge: true \}\);/g, updateReplacement);

// Render status UI with normalizeOrderStatus
const statusUiReplacement = `
                        <div className="relative">
                          {(() => {
                            const { label, colorClass } = normalizeOrderStatus(ord.status);
                            return (
                              <select
                                value={
                                  ord.status === 'SELESAI' || ord.status === 'Selesai' ? 'Selesai' :
                                  ord.status === 'CANCEL' || ord.status === 'Cancel' || ord.status === 'DIBATALKAN' ? 'Cancel' :
                                  ord.status === 'READY' || ord.status === 'Ready' ? 'Ready' :
                                  ord.status === 'LOGUL' || ord.status === 'Logul' ? 'Logul' :
                                  ord.status === 'PROSES_WORKER' || ord.status === 'Proses' || ord.status === 'PROSES' || ord.status === 'Diorder' ? 'Proses' : 
                                  'Booking'
                                }
                                onChange={(e) => updateLocalStatus(ord.id, e.target.value)}
                                className={\`appearance-none pl-3 pr-8 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/50 \${colorClass}\`}
                              >
                                <option value="Booking">⏳ Booking</option>
                                <option value="Proses">⚡ Proses</option>
                                <option value="Ready">✨ Ready</option>
                                <option value="Logul">🔒 Logul</option>
                                <option value="Selesai">✅ Selesai</option>
                                <option value="Cancel">❌ Cancel</option>
                              </select>
                            );
                          })()}
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                        </div>
`;

content = content.replace(/<div className="relative">\s*<select\s*value=\{[^}]+\}\s*onChange=\{\(e\) => updateLocalStatus\(ord\.id, e\.target\.value\)\}[\s\S]*?<\/div>/g, statusUiReplacement);


fs.writeFileSync('src/components/admin/JokiOrdersPanel.tsx', content);
