const fs = require('fs');
let content = fs.readFileSync('src/components/customer/CustomerChat.tsx', 'utf8');

const newRoomIdLogic = `
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser?.id) {
      setActiveRoomId(null);
      return;
    }
    
    const resolveChatRoom = async () => {
      try {
        const { normalizePhone } = await import('../../utils/phoneUtils');
        const cleanPhone = normalizePhone(currentUser?.phone || (currentUser as any)?.whatsapp || (currentUser as any)?.whatsappNumber);
        const { getDoc, doc, collection, query, where, getDocs } = await import('firebase/firestore');
        const { db } = await import('../../lib/firebase');
        
        let foundId = null;
        
        // 1. Dokumen chats/chat_\${cleanPhone} (Room dari WA)
        if (cleanPhone) {
          const docWA = await getDoc(doc(db, 'chats', \`chat_\${cleanPhone}\`));
          if (docWA.exists()) foundId = \`chat_\${cleanPhone}\`;
        }
        
        // 2. Dokumen chats/room_\${currentUser.id} (Legacy)
        if (!foundId) {
          const docLegacy = await getDoc(doc(db, 'chats', \`room_\${currentUser.id}\`));
          if (docLegacy.exists()) foundId = \`room_\${currentUser.id}\`;
        }
        
        // 3. Dokumen chats/chat_\${currentUser.id} (UID based)
        if (!foundId) {
          const docUid = await getDoc(doc(db, 'chats', \`chat_\${currentUser.id}\`));
          if (docUid.exists()) foundId = \`chat_\${currentUser.id}\`;
        }
        
        // 4. Query based
        if (!foundId) {
          const chatsRef = collection(db, 'chats');
          if (cleanPhone) {
             const qPhone = query(chatsRef, where('whatsapp', '==', cleanPhone));
             const sPhone = await getDocs(qPhone);
             if (!sPhone.empty) foundId = sPhone.docs[0].id;
          }
          if (!foundId) {
             const qUid = query(chatsRef, where('userId', '==', currentUser.id));
             const sUid = await getDocs(qUid);
             if (!sUid.empty) foundId = sUid.docs[0].id;
          }
        }
        
        // Fallback create new
        if (!foundId) {
          foundId = cleanPhone ? \`chat_\${cleanPhone}\` : \`room_\${currentUser.id}\`;
        }
        
        setActiveRoomId(foundId);
      } catch (err) {
        console.error("Error resolving chat room:", err);
        setActiveRoomId(\`room_\${currentUser?.id}\`);
      }
    };
    resolveChatRoom();
  }, [currentUser?.id, currentUser?.phone, (currentUser as any)?.whatsapp, (currentUser as any)?.whatsappNumber]);
`;

content = content.replace(/const activeRoomId = useMemo\(\(\) => \{[\s\S]*?return null;\n  \}, \[currentUser\?\.id\]\);/, newRoomIdLogic.trim());

fs.writeFileSync('src/components/customer/CustomerChat.tsx', content);
