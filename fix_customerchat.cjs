const fs = require('fs');
let content = fs.readFileSync('src/components/customer/CustomerChat.tsx', 'utf8');

content = content.replace(/rawTime\.toDate\(\)\.getTime\(\)/g, "(rawTime?.toDate ? rawTime.toDate().getTime() : new Date(rawTime || 0).getTime())");
content = content.replace(/data\.createdAt\.toDate\(\)\.toISOString\(\)/g, "(data.createdAt?.toDate ? data.createdAt.toDate() : new Date()).toISOString()");
content = content.replace(/rawCreatedAt\.toDate\(\)\.toISOString\(\)/g, "(rawCreatedAt?.toDate ? rawCreatedAt.toDate() : new Date()).toISOString()");

content = content.replace(/onSnapshot\(([^,]+),\s*(async\s*)?\(([^)]+)\)\s*=>\s*\{([\s\S]*?)\n(\s*)\}\)/g, "onSnapshot($1, $2($3) => {$4\n$5}, (error) => { console.error('Firestore onSnapshot error caught:', error); })");

fs.writeFileSync('src/components/customer/CustomerChat.tsx', content);
