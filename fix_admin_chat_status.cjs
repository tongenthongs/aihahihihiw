const fs = require('fs');
let content = fs.readFileSync('src/components/admin/AdminPortal.tsx', 'utf8');

// Replace handleUpdateChatStatusHeader with simple function, as it's already handled by updateOrderStatusGlobal
const newHandleUpdate = `
  const handleUpdateChatStatusHeader = async (chatId: string, newStatus: string) => {
    // Note: status update is fully omni-directional via updateOrderStatusGlobal in AppContext.
    // We do not need to manually override the chat doc here.
    return true;
  };
`;
content = content.replace(/const handleUpdateChatStatusHeader = async \([\s\S]*?async function getChatRoomData\(chatId: string\)/, newHandleUpdate + '\n  async function getChatRoomData(chatId: string)');

fs.writeFileSync('src/components/admin/AdminPortal.tsx', content);
