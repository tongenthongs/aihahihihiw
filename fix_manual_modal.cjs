const fs = require('fs');
let content = fs.readFileSync('src/components/admin/ManualWAOrderModal.tsx', 'utf8');

content = content.replace(/const isSameProduct = ordPackage === \(selectedPackageObj as any\)\?\.name\?\.toLowerCase\(\)\.trim\(\);/g, "const isSameProduct = ordPackage === summaryString.toLowerCase().trim();");

fs.writeFileSync('src/components/admin/ManualWAOrderModal.tsx', content);
