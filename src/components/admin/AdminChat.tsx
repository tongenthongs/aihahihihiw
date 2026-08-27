import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  Search, CheckCheck, RefreshCw, ShoppingCart, Plus, 
  Eye, EyeOff, Paperclip, Send, Zap, Trash2, ShieldAlert,
  AlertCircle, AlertTriangle, Check, X, User, Phone, Tag, Clock, ChevronRight, FileText, CheckCircle2, MessageSquare
} from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { GameOrder, ChatMessage, UserRole, OrderStatus } from '../../types';
import { SafeImage } from '../common/SafeImage';
import { ChatMessageRenderer } from '../common/ChatMessageRenderer';
import { ROBLOX_JOKI_RULES } from '../../utils/rulesConstants';
import { sendExpiredWarningMessage, buildExpiredWarningText } from '../../lib/giftExpirationService';
import { ManualWAOrderModal } from './ManualWAOrderModal';
import { resolveCustomerName } from '../../utils/customerNameUtils';
import { normalizeOrderStatus } from '../../utils/orderUtils';

// Memoized Chat Room List Item for high performance and zero UI freezing
const ChatRoomListItem = React.memo<{
  room: any;
  isSelected: boolean;
  onSelect: (id: string) => void;
  users?: any[];
}>(({ room, isSelected, onSelect, users = [] }) => {
  const roomName = resolveCustomerName(room, users);
  const lastMsg = room.lastMessage || room.last_message || 'Tidak ada pesan terbaru';
  const unread = typeof room.unreadCount === 'number' && room.unreadCount > 0 
    ? room.unreadCount 
    : (room.is_read_admin === false ? 1 : 0);

  const formatItemTime = (t: any) => {
    if (!t) return '';
    try {
      const d = t?.toDate ? t.toDate() : (t?.seconds ? new Date(t.seconds * 1000) : new Date(t));
      return isNaN(d.getTime()) ? '' : d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
    } catch {
      return '';
    }
  };

  return (
    <div
      onClick={() => onSelect(room.id)}
      className={`p-3.5 cursor-pointer transition-all flex items-center gap-3 relative border-l-4 ${
        isSelected
          ? 'bg-[#202c33] border-[#00E676]'
          : unread > 0
          ? 'bg-emerald-950/20 border-emerald-500 hover:bg-emerald-900/30'
          : 'border-transparent hover:bg-[#202c33]/50'
      }`}
    >
      {/* Avatar Initial with Online Dot */}
      <div className="w-10 h-10 rounded-full bg-[#005C4B] text-white font-bold flex items-center justify-center shrink-0 relative">
        {roomName[0]?.toUpperCase() || 'C'}
        <span className="absolute top-0 right-0 w-3 h-3 bg-emerald-400 border-2 border-[#111b21] rounded-full shadow-sm" />
      </div>

      {/* Room Metadata */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5 gap-1">
          <h4 className={`text-xs truncate ${unread > 0 ? 'font-black text-emerald-300' : 'font-bold text-slate-100'}`}>
            {roomName}
          </h4>
          <span className="text-[10px] text-slate-400 shrink-0">
            {formatItemTime(room.updatedAt || room.lastMessageTime)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-1.5 mt-0.5">
          <p className={`text-[11px] truncate leading-snug flex-1 ${unread > 0 ? 'text-slate-200 font-semibold' : 'text-slate-400'}`}>
            {lastMsg}
          </p>
          {unread > 0 && (
            <span className="flex items-center justify-center min-w-[20px] h-[20px] px-1.5 bg-emerald-500 text-slate-950 font-black text-[11px] rounded-full shrink-0 shadow-lg">
              {unread}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
          {(() => {
            const currentStatus = room.status || room.orderStatus || (room.tag && room.tag !== 'Direct Chat' ? 'BOOKING' : null);
            if (currentStatus) {
              const { label, colorClass } = normalizeOrderStatus(currentStatus);
              return (
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border uppercase tracking-wider ${colorClass}`}>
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
      </div>
    </div>
  );
});

ChatRoomListItem.displayName = 'ChatRoomListItem';

export interface AdminChatProps {
  currentUser?: any;
  orders: GameOrder[];
  uniqueChats: any[];
  chatMessagesIndex: Record<string, string[]>;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  activeOrder: GameOrder | null;
  activeMessages: any[];
  onSendMessage: (text: string, mediaFile?: File | null) => Promise<void>;
  onStatusChange: (orderId: string, status: string) => void;
  onDeleteChat: (chatId: string) => void;
  onMarkAllRead: () => Promise<void>;
  onPurgeEmptyChats: () => Promise<void>;
  onRequestReview?: () => void;
  quickReplies?: Array<{ id: string; shortcut: string; title: string; message: string }>;
  users?: any[];
  items?: any[];
  onOpenOrderModal?: (order: Partial<GameOrder>) => void;
}

// 🗓️ HELPER FORMAT PEMBATAS TANGGAL CHAT (DATE DIVIDER)
export const formatChatDividerDate = (timestamp: any): string => {
  if (!timestamp) return 'Hari ini';
  let date: Date;
  if (timestamp instanceof Date) {
    date = timestamp;
  } else if (typeof timestamp === 'number') {
    date = new Date(timestamp);
  } else if (timestamp?.toDate && typeof timestamp.toDate === 'function') {
    date = timestamp.toDate();
  } else if (timestamp?.seconds) {
    date = new Date(timestamp.seconds * 1000);
  } else if (typeof timestamp === 'string') {
    date = new Date(timestamp);
  } else {
    date = new Date();
  }
  if (isNaN(date.getTime())) return 'Hari ini';

  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Hari ini';
  if (date.toDateString() === yesterday.toDateString()) return 'Kemarin';
  
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const AdminChat: React.FC<AdminChatProps> = ({
  currentUser,
  orders,
  uniqueChats,
  chatMessagesIndex,
  selectedOrderId,
  setSelectedOrderId,
  activeOrder,
  activeMessages,
  onSendMessage,
  onStatusChange,
  onDeleteChat,
  onMarkAllRead,
  onPurgeEmptyChats,
  onRequestReview,
  quickReplies = [],
  users = [],
  items = [],
  onOpenOrderModal
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'unread'>('all');
  const [messageInput, setMessageInput] = useState('');
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null);
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [expandedMediaUrl, setExpandedMediaUrl] = useState<string | null>(null);
  const [viewingProofUrl, setViewingProofUrl] = useState<string | null>(null);
  const [isVerifyingProof, setIsVerifyingProof] = useState(false);
  const [isManualOrderOpen, setIsManualOrderOpen] = useState(false);
  const [warningFeedback, setWarningFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [displayLimit, setDisplayLimit] = useState(50);

  useEffect(() => {
    setDisplayLimit(50);
  }, [searchInput, filterTab]);

  // Auto-dismiss warning feedback banner after 4 seconds
  useEffect(() => {
    if (!warningFeedback) return;
    const timer = setTimeout(() => setWarningFeedback(null), 4000);
    return () => clearTimeout(timer);
  }, [warningFeedback]);

  // Handle Payment Proof Verification (Approve)
  const handleApprovePayment = async () => {
    if (!activeOrder && !selectedOrderId) return;
    setIsVerifyingProof(true);
    try {
      const ordId = activeOrder?.id || selectedOrderId;
      const ordAny = activeOrder as any;
      const roomId = selectedOrderId || (ordAny ? `room_${ordAny.customerId || ordAny.userId || ordAny.customer_id}` : null);
      
      // Update order in firestore
      if (activeOrder?.id) {
        await updateDoc(doc(db, 'orders', activeOrder.id), {
          status: 'PROSES_WORKER',
          orderStatus: 'PROSES_WORKER',
          paymentStatus: 'PAID',
          payment_status: 'PAID',
          hasProof: true,
          verifiedAt: new Date().toISOString(),
          verifiedBy: currentUser?.name || currentUser?.username || 'Admin'
        });
        onStatusChange(activeOrder.id, 'PROSES_WORKER');
      }

      // Update chat room metadata
      if (roomId) {
        await updateDoc(doc(db, 'chats', roomId), {
          status: 'PROSES_WORKER',
          paymentStatus: 'PAID',
          is_read_admin: true,
          updatedAt: new Date()
        });
      }

      // Send confirmation message to customer
      await onSendMessage(`✅ Bukti transfer pembayaran untuk order #${ordId} telah diverifikasi oleh Admin. Pesanan Anda kini masuk ke status *PROSES WORKER*.`);
      
      setViewingProofUrl(null);
      setWarningFeedback({
        type: 'success',
        message: 'Pembayaran berhasil diverifikasi & status diubah ke PROSES WORKER!'
      });
    } catch (err: any) {
      console.error('Gagal verifikasi pembayaran:', err);
      alert('Gagal memverifikasi pembayaran: ' + (err?.message || 'Error'));
    } finally {
      setIsVerifyingProof(false);
    }
  };

  // Handle Payment Proof Rejection
  const handleRejectPayment = async () => {
    if (!activeOrder && !selectedOrderId) return;
    const reason = prompt('Masukkan alasan penolakan bukti transfer (opsional):', 'Nominal transfer tidak sesuai / Bukti tidak jelas');
    if (reason === null) return;

    setIsVerifyingProof(true);
    try {
      const ordId = activeOrder?.id || selectedOrderId;
      const ordAny = activeOrder as any;
      const roomId = selectedOrderId || (ordAny ? `room_${ordAny.customerId || ordAny.userId || ordAny.customer_id}` : null);

      if (activeOrder?.id) {
        await updateDoc(doc(db, 'orders', activeOrder.id), {
          status: 'BATAL',
          orderStatus: 'BATAL',
          paymentStatus: 'REJECTED',
          payment_status: 'REJECTED',
          rejectionReason: reason || 'Bukti transfer tidak valid',
          rejectedAt: new Date().toISOString(),
          rejectedBy: currentUser?.name || currentUser?.username || 'Admin'
        });
        onStatusChange(activeOrder.id, 'BATAL');
      }

      if (roomId) {
        await updateDoc(doc(db, 'chats', roomId), {
          status: 'BATAL',
          paymentStatus: 'REJECTED',
          updatedAt: new Date()
        });
      }

      await onSendMessage(`❌ Bukti transfer untuk order #${ordId} DITOLAK oleh Admin.\nAlasan: ${reason || 'Bukti transfer tidak valid/jelas'}.\nSilakan upload ulang bukti transfer yang valid.`);

      setViewingProofUrl(null);
      setWarningFeedback({
        type: 'error',
        message: 'Pembayaran ditolak dan status pesanan diperbarui.'
      });
    } catch (err: any) {
      console.error('Gagal menolak pembayaran:', err);
      alert('Gagal menolak pembayaran: ' + (err?.message || 'Error'));
    } finally {
      setIsVerifyingProof(false);
    }
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const processedRef = useRef(false);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages]);

  // 🎯 Auto-open room based on URL search query or sessionStorage target (Protected against infinite loops)
  const lastOpenedTargetRef = useRef<string | null>(null);

  useEffect(() => {
    if (!uniqueChats || uniqueChats.length === 0) return;

    const params = new URLSearchParams(window.location.search);
    const targetRoom = params.get('room') || sessionStorage.getItem('active_chat_target');

    if (targetRoom && lastOpenedTargetRef.current !== targetRoom) {
      lastOpenedTargetRef.current = targetRoom;
      const matchedRoom = uniqueChats.find((r: any) => 
        r.id === targetRoom || 
        r.room_id === targetRoom || 
        r.order_id === targetRoom ||
        r.customer_id === targetRoom ||
        `room_${r.customer_id}` === targetRoom ||
        r.customer_phone === targetRoom || 
        (r.customer_name && r.customer_name.toLowerCase() === targetRoom.toLowerCase()) ||
        (r.customerName && r.customerName.toLowerCase() === targetRoom.toLowerCase()) ||
        (r.name && r.name.toLowerCase() === targetRoom.toLowerCase()) ||
        (r.roblox_username && r.roblox_username.toLowerCase() === targetRoom.toLowerCase()) ||
        (r.robloxUsername && r.robloxUsername.toLowerCase() === targetRoom.toLowerCase())
      );

      if (matchedRoom) {
        setSelectedOrderId(matchedRoom.id || matchedRoom.room_id || matchedRoom.order_id);
      } else if (orders && orders.length > 0) {
        // Fallback: check orders
        const matchedOrder = orders.find((o: any) =>
          o.id === targetRoom ||
          o.order_id === targetRoom ||
          o.customer_id === targetRoom ||
          `room_${o.customer_id}` === targetRoom ||
          o.customer_phone === targetRoom ||
          (o.customer_name && o.customer_name.toLowerCase() === targetRoom.toLowerCase()) ||
          (o.customerName && o.customerName.toLowerCase() === targetRoom.toLowerCase()) ||
          (o.game_username && o.game_username.toLowerCase() === targetRoom.toLowerCase()) ||
          (o.robloxUsername && o.robloxUsername.toLowerCase() === targetRoom.toLowerCase())
        );
        if (matchedOrder) {
          const roomId = matchedOrder.id?.startsWith?.('room_') ? matchedOrder.id : (matchedOrder.customer_id ? `room_${matchedOrder.customer_id}` : `room_${matchedOrder.id}`);
          setSelectedOrderId(roomId);
        }
      }
      
      // Bersihkan query URL tanpa merefresh halaman agar tidak mengunci navigasi
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch (e) {}
      sessionStorage.removeItem('active_chat_target');
    }
  }, [uniqueChats]);

  // Handle file select
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedMedia(file);
      setMediaPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleClearMedia = () => {
    setSelectedMedia(null);
    if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
    setMediaPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Handle Submit Message (Direct Value from Ref to prevent 1-step delay and double send)
  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const directText = (chatInputRef.current ? chatInputRef.current.value : messageInput).trim();
    if ((!directText && !selectedMedia) || isSending) return;

    // Reset input directly on DOM and state
    if (chatInputRef.current) chatInputRef.current.value = '';
    setMessageInput('');
    const mediaToSend = selectedMedia;
    handleClearMedia();

    setIsSending(true);
    // Execute write immediately
    onSendMessage(directText, mediaToSend)
      .catch((err) => {
        console.error('Error sending message:', err);
      })
      .finally(() => {
        setIsSending(false);
      });
  };

  // Filtered chats
  const unreadRoomsCount = useMemo(() => {
    return (uniqueChats || []).filter(r => (r.unreadCount > 0) || (r.is_read_admin === false && (r.last_sender_role === 'CUSTOMER' || r.last_sender_role === 'customer'))).length;
  }, [uniqueChats]);

  const filteredRooms = useMemo(() => {
    let list = uniqueChats || [];
    if (filterTab === 'unread') {
      list = list.filter(r => (r.unreadCount > 0) || (r.is_read_admin === false && (r.last_sender_role === 'CUSTOMER' || r.last_sender_role === 'customer')));
    }
    if (searchInput.trim()) {
      const q = searchInput.toLowerCase();
      list = list.filter(r => {
        const name = (r.customerName || r.customer_name || r.name || '').toLowerCase();
        const msg = (r.lastMessage || r.last_message || '').toLowerCase();
        const id = (r.id || '').toLowerCase();
        const roblox = (r.robloxUsername || r.roblox_username || '').toLowerCase();
        const phone = (r.phone || r.whatsapp || '').toLowerCase();
        return name.includes(q) || msg.includes(q) || id.includes(q) || roblox.includes(q) || phone.includes(q);
      });
    }
    return list;
  }, [uniqueChats, filterTab, searchInput]);

  // Active room details
  const activeCustomerName = activeOrder?.customer_name || activeOrder?.customerName || 'Customer';
  const activeRobloxUser = activeOrder?.game_username || (activeOrder as any)?.robloxUsername || '';

  return (
    <div className="flex h-full w-full bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      
      {/* ======================================================== */}
      {/* 🚀 PANE 1: CHAT LIST (Kiri) - OMNICHANNEL LIST */}
      {/* ======================================================== */}
      <div className="w-80 bg-[#111b21] border-r border-slate-800 flex flex-col shrink-0">
        
        {/* Header Branding */}
        <div className="p-4 bg-[#202c33] border-b border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-[#00E676] font-black text-sm shadow-md">
                ES
              </div>
              <div>
                <h2 className="text-slate-100 font-black text-sm tracking-wide">Entong Store Chat</h2>
                <p className="text-[10px] text-emerald-400 font-semibold">Realtime Omnichannel Engine</p>
              </div>
            </div>
            <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-[#00E676] text-[10px] font-bold rounded-full">
              Live
            </span>
          </div>

          {/* Search Bar & Manual Order Action */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input 
                type="text" 
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari chat / customer..." 
                className="w-full bg-[#111b21] border border-slate-700 text-slate-200 placeholder:text-slate-500 text-xs pl-8 pr-3 py-2 rounded-xl focus:outline-none focus:border-[#00E676]"
              />
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-500" />
              {searchInput && (
                <button onClick={() => setSearchInput('')} className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs">✕</button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsManualOrderOpen(true)}
              className="px-2.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-md shadow-emerald-600/20 transition-all active:scale-95 shrink-0 cursor-pointer"
              title="Input Transaksi Manual WhatsApp"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Order WA</span>
            </button>
          </div>

          {/* Quick Filter Tabs: Semua vs Belum Dibaca */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#111b21] rounded-xl border border-slate-700/60 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilterTab('all')}
              className={`py-1.5 px-2 rounded-lg transition-all text-center ${
                filterTab === 'all'
                  ? 'bg-[#00E676] text-[#111b21] font-extrabold shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Semua ({uniqueChats.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterTab('unread')}
              className={`py-1.5 px-2 rounded-lg transition-all text-center flex items-center justify-center gap-1.5 ${
                filterTab === 'unread'
                  ? 'bg-rose-500 text-white font-extrabold shadow'
                  : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              <span>Belum Dibaca</span>
              {unreadRoomsCount > 0 && (
                <span className="px-1.5 py-0.2 bg-white text-rose-600 font-extrabold text-[10px] rounded-full">
                  {unreadRoomsCount}
                </span>
              )}
            </button>
          </div>

          {/* Action Row: Tandai Dibaca & Bersihkan */}
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={async () => {
                setIsMarkingRead(true);
                await onMarkAllRead();
                setIsMarkingRead(false);
              }}
              disabled={isMarkingRead}
              className="flex-1 py-1.5 px-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all active:scale-95"
            >
              {isMarkingRead ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCheck className="w-3.5 h-3.5" />}
              <span>Tandai Dibaca</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                if (confirm("Bersihkan room chat kosong tanpa riwayat pesan?")) {
                  setIsPurging(true);
                  await onPurgeEmptyChats();
                  setIsPurging(false);
                }
              }}
              disabled={isPurging}
              className="py-1.5 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all active:scale-95 shrink-0"
              title="Bersihkan Room Kosong"
            >
              {isPurging ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <span>🧹 Bersihkan</span>}
            </button>
          </div>
        </div>

        {/* Conversation List Items */}
        <div 
          className="flex-1 overflow-y-auto divide-y divide-slate-800/60"
          onScroll={(e) => {
            const target = e.currentTarget;
            if (target.scrollHeight - target.scrollTop <= target.clientHeight + 250) {
              if (displayLimit < filteredRooms.length) {
                setDisplayLimit(prev => Math.min(prev + 50, filteredRooms.length));
              }
            }
          }}
        >
          {filteredRooms.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {filterTab === 'unread' ? 'Semua pesan sudah dibaca Admin ✨' : 'Belum ada percakapan.'}
            </div>
          ) : (
            filteredRooms.slice(0, displayLimit).map((room) => {
              const isSelected = room.id === selectedOrderId || (activeOrder && activeOrder.id === room.id);
              return (
                <ChatRoomListItem
                  key={room.id}
                  room={room}
                  isSelected={Boolean(isSelected)}
                  onSelect={setSelectedOrderId}
                  users={users}
                />
              );
            })
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* 🚀 PANE 2: MAIN CHAT AREA (Tengah) - OMNICHANNEL FEED */}
      {/* ======================================================== */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#0b141a] relative">
        {selectedOrderId || activeOrder ? (
          <>
            {/* Top Navigation Header (Strict 1-Row Anti-Wrap) */}
            <div className="h-16 px-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 w-full shrink-0 flex-nowrap z-10">
              {/* Sisi Kiri: Info Pelanggan & Paket (2 Baris Rapi & Truncated) */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1 overflow-hidden">
                {/* Tombol Back / Tutup Chat */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderId(null);
                    processedRef.current = false;
                    try {
                      window.history.replaceState({}, document.title, window.location.pathname);
                    } catch (e) {}
                  }}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
                  title="Kembali / Tutup Chat"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                </button>

                <div className="w-10 h-10 rounded-full bg-[#005C4B] text-white font-bold flex items-center justify-center shrink-0 shadow">
                  {activeCustomerName[0]?.toUpperCase() || 'C'}
                </div>

                <div className="flex flex-col min-w-0 overflow-hidden">
                  {/* Baris 1: Nama Pelanggan, Badge Pembayaran, Nomor WA */}
                  <div className="flex items-center gap-2 truncate">
                    <h3 className="text-slate-100 font-bold text-xs sm:text-sm flex items-center gap-1.5 truncate max-w-[150px] md:max-w-[200px]">
                      <span className="truncate">{activeCustomerName}</span>
                      {activeRobloxUser && (
                        <span className="text-[#00E676] font-mono text-xs shrink-0">(@{activeRobloxUser})</span>
                      )}
                    </h3>
                    
                    {/* Badge Status Pembayaran */}
                    <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[10px] font-black rounded-full uppercase tracking-wider shrink-0 shadow-sm flex items-center gap-1">
                      <span>✓ LUNAS</span>
                    </span>

                    {/* Nomor WA Customer */}
                    {(() => {
                      const custWa = (activeOrder as any)?.whatsapp || (activeOrder as any)?.customer_phone || (activeOrder as any)?.phone || '';
                      if (!custWa) return null;
                      return (
                        <span className="text-[11px] font-mono text-slate-400 shrink-0 hidden sm:inline">
                          ({custWa})
                        </span>
                      );
                    })()}
                  </div>

                  {/* Baris 2: Nama Layanan / Paket */}
                  <p className="text-xs text-slate-400 font-medium truncate mt-0.5 max-w-[180px] md:max-w-[250px]">
                    <span className="text-emerald-400 font-semibold truncate">{activeOrder?.game_name || 'Roblox'}</span>
                    <span className="opacity-50 mx-1.5">•</span>
                    <span className="text-slate-200 truncate">{activeOrder?.package_name || 'Joki Cash'}</span>
                    {activeOrder?.price && (
                      <>
                        <span className="opacity-50 mx-1.5">•</span>
                        <span className="font-bold text-emerald-400 shrink-0">Rp {Number(activeOrder.price).toLocaleString('id-ID')}</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {/* Sisi Kanan: Kumpulan Tombol Aksi 1 Baris Horizontal (Strict 1-Row Flex-Nowrap) */}
              <div className="flex items-center gap-1.5 md:gap-2 shrink-0 flex-nowrap overflow-x-auto pb-0.5 custom-scrollbar">
                {/* 1. [ 🧾 Bukti TF ] */}
                {(() => {
                  const ordAny = activeOrder as any;
                  const currentRoom = uniqueChats.find(c => c.id === selectedOrderId || (activeOrder && activeOrder.id === c.id)) || null;
                  const proofUrl = 
                    ordAny?.paymentProofUrl || 
                    ordAny?.proofUrl || 
                    ordAny?.payment_proof || 
                    ordAny?.proofOfPayment || 
                    ordAny?.buktiTf || 
                    (currentRoom as any)?.latestOrder?.paymentProofUrl || 
                    (currentRoom as any)?.latestOrder?.proofUrl || 
                    (currentRoom as any)?.paymentProofUrl || 
                    (currentRoom as any)?.proofUrl || 
                    (currentRoom as any)?.orderData?.paymentProofUrl || 
                    (currentRoom as any)?.buktiTf || 
                    (currentRoom as any)?.payment_proof || 
                    (currentRoom as any)?.proofOfPayment || '';

                  return (
                    <button
                      type="button"
                      onClick={() => setViewingProofUrl(proofUrl || 'NO_PROOF')}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 shadow active:scale-95 cursor-pointer shrink-0 whitespace-nowrap transition-all ${
                        proofUrl 
                          ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border-emerald-500/40' 
                          : 'bg-slate-800/80 hover:bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                      title={proofUrl ? 'Pratinjau & Verifikasi Bukti Transfer' : 'Lihat Bukti Transfer'}
                    >
                      <span>🧾 Bukti TF</span>
                    </button>
                  );
                })()}

                {/* 2. [ ⚠️ Peringatan Terakhir ] */}
                {(() => {
                  if (!activeOrder) return null;
                  const rawCat = ((activeOrder as any).category || (activeOrder as any).service_type || '').toLowerCase();
                  const isJoki = rawCat.includes('joki') || rawCat.includes('joko') || rawCat.includes('leveling');
                  const rawStatus = (activeOrder.status || '').toUpperCase();
                  const isFinished = rawStatus === 'SELESAI' || rawStatus === 'BATAL' || rawStatus === 'CANCEL';
                  if (isJoki || isFinished) return null;

                  const handleSendWarning = async () => {
                    try {
                      const res = await sendExpiredWarningMessage(activeOrder, false, uniqueChats);
                      if (res.success) {
                        setWarningFeedback({
                          type: 'success',
                          message: '🚨 Pesan Peringatan Terakhir berhasil dikirim ke chat customer!'
                        });
                      } else {
                        const { text } = buildExpiredWarningText(activeOrder);
                        await onSendMessage(text);
                        setWarningFeedback({
                          type: 'success',
                          message: '🚨 Pesan Peringatan Terakhir berhasil dikirim ke chat customer!'
                        });
                      }
                    } catch (err: any) {
                      console.error("Gagal mengirim peringatan terakhir:", err);
                      setWarningFeedback({
                        type: 'error',
                        message: `⚠️ Gagal mengirim peringatan: ${err?.message || 'Silakan coba lagi.'}`
                      });
                    }
                  };

                  return (
                    <button
                      type="button"
                      onClick={handleSendWarning}
                      className="px-2.5 py-1.5 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-rose-500/20 hover:from-amber-500/30 hover:via-orange-500/30 hover:to-rose-500/30 text-amber-300 hover:text-white rounded-xl border border-amber-500/50 transition-colors text-xs font-bold flex items-center gap-1.5 shadow active:scale-95 cursor-pointer shrink-0 whitespace-nowrap"
                      title="Kirim Peringatan Terakhir Langsung ke Chat"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
                      <span>⚠️ Peringatan Terakhir</span>
                    </button>
                  );
                })()}

                {/* 3. [ ⭐ Minta Ulasan ] */}
                {onRequestReview && (
                  <button
                    type="button"
                    onClick={onRequestReview}
                    className="px-2.5 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/30 transition-colors text-xs font-bold flex items-center gap-1.5 shadow shrink-0 whitespace-nowrap cursor-pointer"
                    title="Minta Ulasan"
                  >
                    <span>⭐ Minta Ulasan</span>
                  </button>
                )}

                {/* 4. [ BOOKING ▾ ] */}
                {activeOrder && (
                  <select
                    value={activeOrder.status || 'BOOKING'}
                    onChange={(e) => onStatusChange(activeOrder.id, e.target.value)}
                    className="border border-slate-700 text-xs rounded-xl px-2.5 py-1.5 font-bold cursor-pointer bg-[#111b21] text-emerald-400 focus:outline-none shrink-0 whitespace-nowrap shadow"
                  >
                    <option value="BOOKING">⏳ BOOKING</option>
                    <option value="ANTRIAN_LOGIN">🕒 ANTRIAN LOGIN</option>
                    <option value="PROSES_WORKER">⚡ PROSES WORKER</option>
                    <option value="SELESAI">✓ SELESAI</option>
                    <option value="BATAL">✕ BATAL</option>
                  </select>
                )}

                {/* 5. [ 🗑️ Hapus Chat ] */}
                <button
                  type="button"
                  onClick={() => onDeleteChat(selectedOrderId || activeOrder?.id || '')}
                  className="px-2.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/30 transition-colors text-xs font-bold flex items-center gap-1.5 shadow shrink-0 cursor-pointer whitespace-nowrap"
                  title="Hapus Chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Hapus Chat</span>
                </button>

                {/* 6. [ 📄 Show Info ] */}
                <button
                  type="button"
                  onClick={() => setShowRightSidebar(!showRightSidebar)}
                  className="px-2.5 py-1.5 bg-[#111b21] hover:bg-slate-700 text-[#00E676] rounded-xl border border-slate-700 transition-colors text-xs font-bold flex items-center gap-1.5 shadow shrink-0 cursor-pointer whitespace-nowrap"
                  title="Toggle Info Sidebar"
                >
                  <span>📑 {showRightSidebar ? 'Hide Info' : 'Show Info'}</span>
                </button>
              </div>
            </div>

            {/* Toast / Banner Feedback Peringatan Terakhir */}
            {warningFeedback && (
              <div className={`px-4 py-2.5 text-xs font-bold flex items-center justify-between transition-all animate-fade-in ${
                warningFeedback.type === 'success' 
                  ? 'bg-emerald-500/20 text-emerald-300 border-b border-emerald-500/40' 
                  : 'bg-rose-500/20 text-rose-300 border-b border-rose-500/40'
              }`}>
                <div className="flex items-center gap-2">
                  {warningFeedback.type === 'success' ? (
                    <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <span>{warningFeedback.message}</span>
                </div>
                <button 
                  type="button" 
                  onClick={() => setWarningFeedback(null)}
                  className="text-slate-400 hover:text-white ml-2 text-sm leading-none"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Chat Messages Feed with Date Divider */}
            <div 
              className="flex-1 p-5 overflow-y-auto space-y-3 bg-[#0b141a]" 
              style={{ backgroundImage: 'radial-gradient(circle, #202c33 1px, transparent 1px)', backgroundSize: '24px 24px' }}
            >
              {activeMessages.map((msg, idx) => {
                if (!msg) return null;
                const msgText = msg.message || msg.text || '';
                const msgTime = msg.created || msg.createdAt || msg.timestamp || msg.orderTimestamp || new Date();
                
                // 🚨 DETEKSI PERGANTIAN HARI & DATE DIVIDER
                const currentMsgDate = new Date(msgTime).toDateString();
                const prevMsg = idx > 0 ? activeMessages[idx - 1] : null;
                const prevMsgTime = prevMsg ? (prevMsg.created || prevMsg.createdAt || prevMsg.timestamp || prevMsg.orderTimestamp || new Date()) : null;
                const prevMsgDate = prevMsgTime ? new Date(prevMsgTime).toDateString() : null;
                const showDateDivider = idx === 0 || (currentMsgDate !== prevMsgDate);

                // 🚨 Evaluasi Pengirim Pesan (Admin vs Customer vs System)
                const roleStr = String(msg.senderRole || msg.sender_role || msg.senderRoleFull || msg.role || msg.sender || '').toLowerCase().trim();
                const nameStr = String(msg.senderName || msg.sender_name || '').toLowerCase();

                const isSystem = !!(
                  msg.isSystemMessage || 
                  msg.isSystem || 
                  msg.is_system || 
                  roleStr === 'system' || 
                  (msgText && (msgText.includes('STATUS UPDATE') || msgText.includes('UPDATE STATUS') || msgText.includes('STATUS ORDER') || msgText.includes('[STATUS]') || (msgText.includes('STATUS') && msgText.includes('JOKO'))))
                );

                const isExplicitCustomer = 
                  msg.isCustomer === true ||
                  msg.is_customer === true ||
                  roleStr === 'customer' ||
                  roleStr === 'user' ||
                  roleStr === 'pelanggan' ||
                  nameStr.includes('(customer)') ||
                  nameStr.includes('(pelanggan)');

                const isExplicitAdmin = 
                  msg.isAdmin === true ||
                  msg.is_admin === true ||
                  roleStr === 'admin' ||
                  roleStr === 'owner' ||
                  roleStr === 'staff' ||
                  roleStr === 'worker' ||
                  msg.sender === 'admin' ||
                  msg.sender_id === 'admin' ||
                  msg.senderId === 'admin' ||
                  nameStr.includes('(admin)') ||
                  nameStr.includes('(owner)') ||
                  nameStr.includes('(staff)');

                let isAdmin = false;
                if (isExplicitCustomer) {
                  isAdmin = false;
                } else if (isExplicitAdmin) {
                  isAdmin = true;
                } else {
                  if (msg.sender_id === 'admin' || msg.sender_uid === 'admin' || roleStr === 'admin') {
                    isAdmin = true;
                  } else {
                    isAdmin = false;
                  }
                }

                const isOwner = roleStr === 'owner' || msg.sender_role === 'OWNER' || msg.senderRole === 'OWNER' || nameStr.includes('ceo') || nameStr.includes('owner') || msg.sender_id === 'u-owner-own';
                const rawCustomerName = (msg.senderName || msg.sender_name || 'Customer').replace(/\s*\((customer|pelanggan)\)/gi, '').trim() || 'Customer';

                return (
                  <React.Fragment key={msg.id ? `msg-${msg.id}-${idx}` : `msg-${idx}`}>
                    {/* 🗓️ BADGE PEMBATAS TANGGAL (DATE DIVIDER) */}
                    {showDateDivider && (
                      <div className="flex justify-center my-3 w-full">
                        <span className="bg-slate-800/90 text-slate-300 text-[10px] font-bold px-3.5 py-1 rounded-full shadow-md border border-slate-700/60 backdrop-blur-sm">
                          {formatChatDividerDate(msgTime)}
                        </span>
                      </div>
                    )}

                    {/* System Card */}
                    {isSystem ? (
                      <div className="flex justify-center my-2 px-2 w-full">
                        <div className="bg-[#111b21] border border-emerald-500/30 rounded-xl px-4 py-2 max-w-sm text-center shadow-md">
                          <div className="flex items-center justify-center gap-1.5 text-[#00E676] font-bold text-[10px] uppercase tracking-wider mb-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#00E676] animate-pulse" />
                            <span>NOTIFIKASI SISTEM JOKO</span>
                          </div>
                          <p className="text-slate-200 text-xs font-medium leading-relaxed whitespace-pre-wrap">
                            {msgText}
                          </p>
                          <span className="text-[9px] text-emerald-400/60 mt-1 block">
                            {new Date(msgTime).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* Chat Bubble: Customer on LEFT, Admin on RIGHT */
                      <div className={`w-full flex my-2 ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] md:max-w-[60%] p-3 rounded-2xl shadow-md transition-all ${
                          isAdmin 
                            ? 'bg-emerald-600 text-white rounded-br-sm' 
                            : 'bg-slate-800 border border-slate-700 text-slate-100 rounded-tl-sm'
                        }`}>
                          {/* Header Nama Pengirim */}
                          <div className={`text-[11px] font-semibold mb-1 ${
                            isAdmin 
                              ? (isOwner ? 'text-amber-200 font-bold' : 'text-white/90 font-semibold') 
                              : 'text-emerald-400 font-semibold'
                          }`}>
                            {isAdmin ? (isOwner ? '👑 Ceo Entong (Owner)' : 'Admin (Anda)') : `${rawCustomerName} (Pelanggan)`}
                          </div>

                          {/* Media Preview */}
                          {(msg.media_url || msg.mediaUrl) && (
                            <div className="my-2 max-w-xs cursor-pointer" onClick={() => setExpandedMediaUrl(msg.media_url || msg.mediaUrl)}>
                              <SafeImage
                                src={msg.media_url || msg.mediaUrl}
                                alt="Attachment"
                                className="w-full max-h-60 rounded-lg object-cover mb-2 border border-slate-700 shadow hover:opacity-90 transition-opacity"
                              />
                            </div>
                          )}

                          <ChatMessageRenderer text={msg.text || msg.message || ''} />

                          {/* Footer Waktu & Status */}
                          <div className={`flex items-center justify-end gap-1 text-[10px] mt-1 ${isAdmin ? 'text-emerald-200' : 'text-slate-400'}`}>
                            <span>{new Date(msgTime).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</span>
                            {isAdmin && <span>✓✓</span>}
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Reply & Send Rules Toolbar */}
            <div className="bg-[#111b21] px-4 py-2.5 border-t border-slate-800 flex gap-2 flex-wrap items-center z-10">
              <button
                type="button"
                onClick={() => {
                  onSendMessage(ROBLOX_JOKI_RULES);
                }}
                className="px-3 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 rounded-xl text-xs whitespace-nowrap border border-emerald-500/40 transition-colors flex items-center gap-1.5 font-black shadow cursor-pointer"
                title="Kirim Rules Joko secara instan ke pelanggan"
              >
                📜 Kirim Rules Joko
              </button>

              <span className="text-slate-700">|</span>

              <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1 shrink-0">
                <Zap className="w-3 h-3 text-[#00E676]" /> Quick Reply:
              </span>
              {quickReplies.map((qr, idx) => (
                <button
                  key={qr.id ? `qr-${qr.id}-${idx}` : `qr-${idx}`}
                  type="button"
                  onClick={() => {
                    setMessageInput(qr.message);
                    chatInputRef.current?.focus();
                  }}
                  className="px-3 py-1 bg-[#202c33] hover:bg-slate-700 text-[#00E676] rounded-xl text-xs whitespace-nowrap border border-slate-700 transition-colors cursor-pointer"
                >
                  {qr.shortcut} - {qr.title}
                </button>
              ))}
            </div>

            {/* Media Upload Banner Preview */}
            {mediaPreviewUrl && (
              <div className="bg-[#202c33] px-4 py-2 border-t border-slate-800 flex items-center justify-between z-10">
                <div className="flex items-center gap-3">
                  <SafeImage src={mediaPreviewUrl} alt="Preview" className="w-12 h-12 object-cover rounded-lg border border-slate-700" />
                  <span className="text-xs text-slate-300 font-medium">Lampiran siap dikirim</span>
                </div>
                <button type="button" onClick={handleClearMedia} className="text-rose-400 hover:text-rose-300 text-xs font-bold px-2 py-1 cursor-pointer">
                  ✕ Batal
                </button>
              </div>
            )}

            {/* Chat Input Bar */}
            <form onSubmit={handleSend} className="p-3 bg-[#202c33] border-t border-slate-800 flex items-center gap-2 z-10">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,video/*"
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-slate-400 hover:text-[#00E676] p-2 rounded-xl hover:bg-slate-800 transition cursor-pointer shrink-0"
                title="Kirim Foto / Video"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <div className="flex-1 bg-[#111b21] border border-slate-700 focus-within:border-[#00E676] rounded-xl px-3 py-1.5 flex items-center transition-colors min-h-[42px]">
                <textarea
                  ref={chatInputRef}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => {
                    // Tekan Enter untuk mengirim, Shift + Enter untuk baris baru
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  rows={1}
                  placeholder="Ketik balasan pesan... (Ketik / untuk template)"
                  className="flex-1 bg-transparent text-slate-100 text-xs sm:text-sm focus:outline-none resize-none overflow-y-auto max-h-32 leading-relaxed whitespace-pre-wrap py-1 px-0.5"
                />
              </div>

              <button
                type="submit"
                disabled={isSending || (!messageInput.trim() && !selectedMedia)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition shadow-md shrink-0 ${
                  isSending || (!messageInput.trim() && !selectedMedia)
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-[#00E676] hover:bg-[#00c853] text-[#111b21] cursor-pointer active:scale-95'
                }`}
              >
                <span>Kirim</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-xs space-y-2">
            <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-600 text-2xl">
              💬
            </div>
            <p className="font-semibold text-slate-400">Pilih chat customer di panel kiri untuk memulai.</p>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 🚀 PANE 3: INFO & MEDIA SIDEBAR (Kanan) - CUSTOMER INFO */}
      {/* ======================================================== */}
      {(selectedOrderId || activeOrder) && showRightSidebar && (
        <div className="w-80 bg-[#111b21] border-l border-slate-800 flex flex-col p-4 overflow-y-auto shrink-0 space-y-5 hidden lg:flex">
          
          {/* Customer Info Card */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2 mb-3 flex items-center justify-between">
              <span>Profil Customer</span>
              {(() => {
                const ordAny = activeOrder as any;
                const currentRoom = uniqueChats.find(c => c.id === selectedOrderId || (activeOrder && activeOrder.id === c.id)) || null;
                const currentStatus = ordAny?.status || ordAny?.orderStatus || currentRoom?.status || currentRoom?.orderStatus || 'NEW';
                
                if (currentStatus === 'NEW' && (!activeOrder && !currentRoom)) return <span className="text-[10px] text-slate-500 bg-slate-800/50 px-2 py-0.5 rounded-full border border-slate-700">No Active Order</span>;
                
                const { label, colorClass } = normalizeOrderStatus(currentStatus);
                return (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${colorClass}`}>
                    {label}
                  </span>
                );
              })()}
            </h3>

            <div className="bg-[#202c33] p-3.5 rounded-2xl border border-slate-700 space-y-3">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">Nama Lengkap</p>
                <p className="text-xs font-bold text-slate-100">{activeCustomerName}</p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">Username Roblox</p>
                <p className="text-xs font-mono font-bold text-[#00E676]">
                  {activeRobloxUser ? `@${activeRobloxUser}` : 'Belum diisi'}
                </p>
              </div>

              <div>
                <p className="text-[10px] text-slate-400 uppercase font-semibold">No WhatsApp</p>
                <p className="text-xs font-bold text-slate-200">
                  {activeOrder?.customer_phone || (activeOrder as any)?.whatsapp || '-'}
                </p>
              </div>
            </div>
          </div>

          {/* Omnichannel Labels */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2 mb-3">
              Labels & Status
            </h3>
            <div className="flex flex-wrap gap-2">
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 px-3 py-1 rounded-full text-[10px] font-bold">
                🏷️ Penjualan
              </span>
              <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-3 py-1 rounded-full text-[10px] font-bold">
                ⏳ Menunggu Joko
              </span>
              <span className="bg-sky-500/20 text-sky-300 border border-sky-500/40 px-3 py-1 rounded-full text-[10px] font-bold">
                ⚡ Entong Store
              </span>
            </div>
          </div>

          {/* Order Details */}
          {activeOrder && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800 pb-2 mb-3">
                Detail Order Joko
              </h3>

              <div className="bg-[#202c33] p-3.5 rounded-2xl border border-slate-700 space-y-3">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Game & Paket</p>
                  <p className="text-xs font-bold text-slate-100">{activeOrder.game_name} - {activeOrder.package_name}</p>
                </div>

                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Biaya</p>
                  <p className="text-sm font-mono font-bold text-emerald-400">
                    Rp {(activeOrder.price ?? 0).toLocaleString('id-ID')}
                  </p>
                </div>

                {activeOrder.cloud_number && (
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Nomor Cloud Joko</p>
                    <p className="text-xs font-mono font-bold text-sky-300 bg-sky-950/60 border border-sky-500/40 px-2 py-1 rounded-lg">
                      ☁️ {activeOrder.cloud_number}
                    </p>
                  </div>
                )}

                {activeOrder.game_password && (
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Password Akun</p>
                    <p className="text-xs font-mono bg-[#111b21] p-1.5 rounded text-slate-200">
                      {activeOrder.game_password}
                    </p>
                  </div>
                )}

                {activeOrder.note && (
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase font-semibold">Catatan</p>
                    <p className="text-xs text-amber-300 italic">{activeOrder.note}</p>
                  </div>
                )}
              </div>

              {onOpenOrderModal && (
                <button
                  type="button"
                  onClick={() => onOpenOrderModal(activeOrder)}
                  className="w-full mt-3 py-2.5 px-3 bg-[#00E676]/20 hover:bg-[#00E676]/30 text-[#00E676] rounded-xl font-bold border border-[#00E676]/40 flex items-center justify-center gap-1.5 transition text-xs shadow"
                >
                  <Plus className="w-4 h-4" /> Edit / Tambah Order Joko
                </button>
              )}
            </div>
          )}

        </div>
      )}

      {/* Media Modal Lightbox Expand */}
      {expandedMediaUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4" onClick={() => setExpandedMediaUrl(null)}>
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <SafeImage src={expandedMediaUrl} alt="Expanded" className="max-w-full max-h-[85vh] rounded-2xl border border-slate-700 shadow-2xl" />
            <button
              onClick={() => setExpandedMediaUrl(null)}
              className="absolute -top-3 -right-3 w-8 h-8 bg-rose-600 hover:bg-rose-500 text-white rounded-full font-black text-sm flex items-center justify-center shadow-lg"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Proof of Payment Modal & Verification Actions */}
      {viewingProofUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in" onClick={() => setViewingProofUrl(null)}>
          <div className="bg-[#111b21] border border-slate-800 rounded-2xl p-5 max-w-lg w-full shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <span>🧾 Verifikasi Bukti Transfer</span>
                </h3>
                <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-full border border-emerald-500/30">
                  {activeOrder ? `#${activeOrder.id.slice(-6)}` : 'Chat Room'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingProofUrl(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-[#202c33] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewingProofUrl && viewingProofUrl !== 'NO_PROOF' ? (
              <div className="bg-black/40 rounded-xl p-2 border border-slate-800 flex items-center justify-center overflow-auto max-h-[60vh]">
                <img
                  src={viewingProofUrl}
                  alt="Bukti Transfer"
                  className="max-h-[55vh] object-contain rounded-lg shadow-inner"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const parent = e.currentTarget.parentElement;
                    if (parent) {
                      parent.innerHTML = `
                        <div class="p-8 text-center text-slate-400 space-y-2">
                          <p class="font-bold text-sm text-rose-400">Gambar Bukti Rusak / Kedaluwarsa</p>
                          <p class="text-xs">Link bukti transfer tidak dapat diakses.</p>
                        </div>
                      `;
                    }
                  }}
                />
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-900/50 rounded-xl border border-slate-800 space-y-2">
                <p className="text-3xl">🧾</p>
                <h4 className="font-bold text-sm text-slate-200">Belum Ada Bukti Transfer</h4>
                <p className="text-xs text-slate-400">Customer belum mengunggah foto struk/bukti transfer untuk transaksi ini.</p>
              </div>
            )}

            {/* Action Buttons: Verifikasi, Tolak, Fullscreen, Tutup */}
            <div className="space-y-2 pt-1 border-t border-slate-800">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleApprovePayment}
                  disabled={isVerifyingProof}
                  className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-emerald-800 text-white text-xs font-black rounded-xl transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isVerifyingProof ? 'Memproses...' : '✓ Setujui & Proses'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRejectPayment}
                  disabled={isVerifyingProof}
                  className="py-2.5 px-3 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/40 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <X className="w-4 h-4" />
                  <span>✕ Tolak Pembayaran</span>
                </button>
              </div>

              <div className="flex items-center justify-between pt-1">
                {viewingProofUrl && viewingProofUrl !== 'NO_PROOF' ? (
                  <a
                    href={viewingProofUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
                  >
                    Buka Gambar Tab Baru ↗
                  </a>
                ) : (
                  <span className="text-xs text-slate-500">Menunggu unggahan customer</span>
                )}
                <button
                  type="button"
                  onClick={() => setViewingProofUrl(null)}
                  className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Input Transaksi Manual WhatsApp */}
      <ManualWAOrderModal
        isOpen={isManualOrderOpen}
        onClose={() => setIsManualOrderOpen(false)}
        catalogs={items}
        onOrderCreated={(newOrd) => {
          if (newOrd?.id) {
            setSelectedOrderId(newOrd.id);
          }
        }}
      />

    </div>
  );
};
