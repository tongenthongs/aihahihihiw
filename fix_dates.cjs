const fs = require('fs');

const formatHelper = `const formatOrderDate = (timestamp: any) => {
  if (!timestamp) return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  try {
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    if (isNaN(date.getTime())) {
      return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + 
           date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '-';
  }
};
`;

let content = fs.readFileSync('src/components/admin/JokiOrdersPanel.tsx', 'utf8');

// Insert helper
content = content.replace(/export const JokiOrdersPanel: React\.FC<JokiOrdersPanelProps> = \(\{[\s\S]*?\}\) => \{/, (match) => formatHelper + '\n' + match);

// Replace `{new Date(ord.created || ord.created_at || '').toLocaleDateString('id-ID', {...})}`
content = content.replace(
/\{new Date\(ord\.created \|\| ord\.created_at \|\| ''\)\.toLocaleDateString\('id-ID', \{\s*day: 'numeric',\s*month: 'short',\s*hour: '2-digit',\s*minute: '2-digit'\s*\}\)\}/g,
'{formatOrderDate(ord.created || ord.created_at || ord.createdAt || ord.orderDate)}'
);

fs.writeFileSync('src/components/admin/JokiOrdersPanel.tsx', content);

// Also let's fix it in GiftOrdersPanel if there's any formatOrderDate to make sure it handles the missing field safely
let giftContent = fs.readFileSync('src/components/admin/GiftOrdersPanel.tsx', 'utf8');
giftContent = giftContent.replace(
  /export const parseSafeDate = \(rawDate: any\): Date \| null => \{[\s\S]*?export const formatOrderDate = \(dateVal: any\): string => \{[\s\S]*?return '-';\n  \}\n\};/m,
  `export const parseSafeDate = (rawDate: any): Date | null => {
  if (!rawDate) return null;
  try {
    if (typeof rawDate?.toDate === 'function') return rawDate.toDate();
    if (typeof rawDate?.toMillis === 'function') return new Date(rawDate.toMillis());
    if (rawDate?.seconds) return new Date(rawDate.seconds * 1000);
    if (typeof rawDate === 'number') return new Date(rawDate);
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) return d;
  } catch (e) {
    return null;
  }
  return null;
};

export const formatOrderDate = (timestamp: any) => {
  if (!timestamp) return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  try {
    const date = parseSafeDate(timestamp);
    if (!date || isNaN(date.getTime())) {
      return new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + 
           date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '-';
  }
};`
);
fs.writeFileSync('src/components/admin/GiftOrdersPanel.tsx', giftContent);
