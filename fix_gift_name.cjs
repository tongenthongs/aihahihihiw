const fs = require('fs');
let content = fs.readFileSync('src/components/admin/GiftOrdersPanel.tsx', 'utf8');

const nameReplacement = `{(() => {
                            let dName = ord.customer_name || 'Customer';
                            if (dName === 'Customer') {
                              const validId = (ord as any).userId || (ord as any).userUid || (ord as any).customerUid || (ord as any).customerId;
                              let found = null;
                              if (validId) found = customerList.find(c => c.id === validId || c.uid === validId);
                              if (!found) {
                                const cPhone = normalizePhoneForCheck((ord as any).whatsapp || (ord as any).phone || ord.customer_phone || (ord as any).customerPhone || '');
                                if (cPhone) {
                                  found = customerList.find(c => {
                                    const cp = normalizePhoneForCheck(c.whatsapp || c.phone || c.customer_phone || '');
                                    return cp === cPhone;
                                  });
                                }
                              }
                              if (found && found.name && found.name !== 'Customer') {
                                dName = found.name;
                              } else if (ord.game_user_id && ord.game_user_id !== '-') {
                                dName = ord.game_user_id;
                              }
                            }
                            return <span>{dName}</span>;
                          })()}`;

content = content.replace(/<span>\{ord\.customer_name \|\| 'Customer'\}<\/span>/, nameReplacement);
fs.writeFileSync('src/components/admin/GiftOrdersPanel.tsx', content);
