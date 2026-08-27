const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

const targetStr = "const currentStatusRaw = selectedChatRoom?.orderStatus || selectedChatRoom?.status || activeOrderObj?.orderStatus || activeOrderObj?.status || 'BOOKING';";
const replacementStr = "const currentStatusRaw = activeOrderObj?.orderStatus || activeOrderObj?.status || (selectedChatRoom?.orderStatus !== 'NEW' && selectedChatRoom?.orderStatus) || (selectedChatRoom?.status !== 'NEW' && selectedChatRoom?.status) || 'BOOKING';";

content = content.split(targetStr).join(replacementStr);

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
