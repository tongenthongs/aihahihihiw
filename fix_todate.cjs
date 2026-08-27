const fs = require('fs');
const files = ['src/components/customer/CustomerChat.tsx', 'src/components/customer/CustomerPortal.tsx', 'src/components/admin/AdminPortal.tsx', 'src/context/AppContext.tsx'];

files.forEach(file => {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    
    // Safely replace `.toDate()` calls
    content = content.replace(/date = timestamp\.toDate\(\);/g, "date = timestamp?.toDate ? timestamp.toDate() : new Date(timestamp?.seconds ? timestamp.seconds * 1000 : timestamp);");
    content = content.replace(/rawTime\.toDate\(\)\.getTime\(\)/g, "(rawTime?.toDate ? rawTime.toDate().getTime() : new Date(rawTime?.seconds ? rawTime.seconds * 1000 : rawTime || 0).getTime())");
    content = content.replace(/data\.createdAt\.toDate\(\)\.toISOString\(\)/g, "(data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt?.seconds ? data.createdAt.seconds * 1000 : Date.now())).toISOString()");
    content = content.replace(/rawCreatedAt\.toDate\(\)\.toISOString\(\)/g, "(rawCreatedAt?.toDate ? rawCreatedAt.toDate() : new Date(rawCreatedAt?.seconds ? rawCreatedAt.seconds * 1000 : Date.now())).toISOString()");
    
    fs.writeFileSync(file, content);
  }
});
