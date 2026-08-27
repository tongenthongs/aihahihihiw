const fs = require('fs');
let content = fs.readFileSync('src/components/admin/GiftOrdersPanel.tsx', 'utf8');

if (!content.includes('updateOrderStatusGlobal')) {
  content = content.replace(/import \{ executeCancelOrderWithAutoRefund \} from '\.\.\/\.\.\/lib\/orderRefund';/, "import { executeCancelOrderWithAutoRefund } from '../../lib/orderRefund';\nimport { updateOrderStatusGlobal, normalizeOrderStatus } from '../../utils/orderUtils';");
}

const updateReplacement = `
      await updateOrderStatusGlobal(docId, newStatus, order.customer_phone || order.whatsapp || '', order.userId || order.userUid || '');
`;

content = content.replace(/const updateData: any = \{[\s\S]*?await setDoc\(orderRef, updateData, \{ merge: true \}\);/g, updateReplacement);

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
                                  ord.status === 'PROSES_WORKER' || ord.status === 'Proses' || ord.status === 'PROSES' || ord.status === 'Diorder' ? 'Diorder' : 
                                  'Booking'
                                }
                                onChange={(e) => handleUpdateStatus(ord, e.target.value)}
                                className={\`appearance-none pl-3 pr-8 py-1.5 rounded-xl text-xs font-bold border outline-none cursor-pointer transition shadow-sm \${colorClass}\`}
                              >
                                <option value="Booking">⏳ Booking</option>
                                <option value="Diorder">⚡ Diorder</option>
                                <option value="Ready">✨ Ready</option>
                                <option value="Selesai">✅ Selesai</option>
                                <option value="Cancel">❌ Cancel</option>
                              </select>
                            );
                          })()}
                          <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none opacity-60" />
                        </div>
`;

content = content.replace(/<select\s*value=\{ord\.status\}\s*onChange=\{\(e\) => handleUpdateStatus\(ord, e\.target\.value\)\}[\s\S]*?<\/select>/g, statusUiReplacement);

fs.writeFileSync('src/components/admin/GiftOrdersPanel.tsx', content);
