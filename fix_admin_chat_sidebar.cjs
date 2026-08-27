const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminChat.tsx', 'utf8');

const replacement = `
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2 mb-3 flex items-center justify-between">
              <span>Profil Customer</span>
              {(() => {
                const ordAny = activeOrder as any;
                const currentRoom = uniqueChats.find(c => c.id === selectedOrderId || (activeOrder && activeOrder.id === c.id)) || null;
                const currentStatus = ordAny?.status || ordAny?.orderStatus || currentRoom?.status || currentRoom?.orderStatus || 'NEW';
                
                if (currentStatus === 'NEW' && (!activeOrder && !currentRoom)) return <span className="text-[10px] text-slate-500 bg-slate-800/50 px-2 py-0.5 rounded-full border border-slate-700">No Active Order</span>;
                
                const { label, colorClass } = normalizeOrderStatus(currentStatus);
                return (
                  <span className={\`text-[10px] px-2 py-0.5 rounded-full border font-bold \${colorClass}\`}>
                    {label}
                  </span>
                );
              })()}
            </h3>
`;

content = content.replace(/<h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2 mb-3 flex items-center justify-between">[\s\S]*?<\/h3>/, replacement.trim());

fs.writeFileSync('src/components/admin/AdminChat.tsx', content);
