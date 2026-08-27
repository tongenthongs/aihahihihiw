const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminChat.tsx', 'utf8');

const replacement = `
        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          {(() => {
            const currentStatus = room.status || room.orderStatus || (room.tag && room.tag !== 'Direct Chat' ? 'BOOKING' : null);
            if (currentStatus) {
              const { label, colorClass } = normalizeOrderStatus(currentStatus);
              return (
                <span className={\`text-[9px] px-1.5 py-0.5 rounded font-black border uppercase tracking-wider \${colorClass}\`}>
                  {label}
                </span>
              );
            }
            return null;
          })()}
          {room.tag && room.tag !== 'Direct Chat' && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#111b21] text-emerald-400 font-mono border border-slate-700 truncate max-w-[120px]">
              {room.tag}
            </span>
          )}
        </div>
`;

content = content.replace(/\{room\.tag && \([\s\S]*?<\/span>\n\s*\)\}/, replacement.trim());

fs.writeFileSync('src/components/admin/AdminChat.tsx', content);
