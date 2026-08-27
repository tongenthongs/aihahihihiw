const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const replacementSelesai = `
                  onClick={async () => {
                    if (viewingProofOrder) {
                      const targetOrderId = viewingProofOrder.id || (viewingProofOrder as any).orderId || '';
                      await handleStatusChange(targetOrderId, 'SELESAI');
                      const targetRoom = viewingProofOrder?.customer_id ? (viewingProofOrder.customer_id.startsWith('guest_') || viewingProofOrder.customer_id.startsWith('room_') ? viewingProofOrder.customer_id : \`room_\${viewingProofOrder.customer_id}\`) : (viewingProofOrder?.id?.startsWith('room_') ? viewingProofOrder.id : \`room_\${viewingProofOrder?.id}\`);
                      sendMessage(
                        targetRoom.startsWith('room_') ? targetRoom : \`room_\${targetRoom}\`,
                        \`🎉 Orderan #\${(viewingProofOrder?.id || '')} (\${(viewingProofOrder?.game_name || '')} - \${(viewingProofOrder?.package_name || '')}) telah SELESAI dikerjakan!\\n\\nTerima kasih telah order di Entong Store!\`
                      );
                      setViewingProofOrder(null);
                      setIsImageZoomed(false);
                    }
                  }}
`;

const replacementBatal = `
                  onClick={async () => {
                    if (viewingProofOrder) {
                      const targetOrderId = viewingProofOrder.id || (viewingProofOrder as any).orderId || '';
                      await handleStatusChange(targetOrderId, 'CANCEL');
                      const targetRoom = viewingProofOrder?.customer_id ? (viewingProofOrder.customer_id.startsWith('guest_') || viewingProofOrder.customer_id.startsWith('room_') ? viewingProofOrder.customer_id : \`room_\${viewingProofOrder.customer_id}\`) : (viewingProofOrder?.id?.startsWith('room_') ? viewingProofOrder.id : \`room_\${viewingProofOrder?.id}\`);
                      sendMessage(
                        targetRoom.startsWith('room_') ? targetRoom : \`room_\${targetRoom}\`,
                        \`❌ Pembayaran sebesar Rp \${(viewingProofOrder?.price ?? 0)?.toLocaleString?.('id-ID')} untuk order #\${(viewingProofOrder?.id || '')} belum masuk atau tidak berhasil diverifikasi.\\n\\nMohon kirimkan ulang foto/bukti bayar yang jelas secara manual lewat chat ini. Terima kasih!\`
                      );
                      setViewingProofOrder(null);
                      setIsImageZoomed(false);
                    }
                  }}
`;

content = content.replace(/onClick=\{async \(\) => \{\n\s*const targetRoom = viewingProofOrder\?\.customer_id[\s\S]*?setIsImageZoomed\(false\);\n\s*\}\}/, replacementSelesai.trim());
content = content.replace(/onClick=\{\(\) => \{\n\s*updateOrderStatus\(\(viewingProofOrder\?\.id[\s\S]*?setViewingProofOrder\(null\);\n\s*\}\}/, replacementBatal.trim());

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
