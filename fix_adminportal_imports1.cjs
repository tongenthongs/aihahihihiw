const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

content = content.replace(/const \{ db, getDocs, collection, query, where \} = await import\('\.\.\/\.\.\/lib\/firebase'\);/g, "const { db } = await import('../../lib/firebase');\n      const { getDocs, collection, query, where } = await import('firebase/firestore');");

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
