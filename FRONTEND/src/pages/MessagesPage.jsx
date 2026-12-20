import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Flag,
  MessageSquare,
  Send,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import LoadingState from '../components/LoadingState';
import ReportModal from '../components/ReportModal';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { resolveMediaUrl } from '../utils/media';

const formatTime = (dateValue) => {
  if (!dateValue) return '';
  return new Date(dateValue).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDateLabel = (dateValue) => {
  if (!dateValue) return '';
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

function MessagesPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('chats'); // 'chats' | 'requests' | 'connections'

  const [conversations, setConversations] = useState([]);
  const [incomingPending, setIncomingPending] = useState([]);
  const [outgoingPending, setOutgoingPending] = useState([]);
  const [acceptedConnections, setAcceptedConnections] = useState([]);

  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draftMessage, setDraftMessage] = useState('');

  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [reportTarget, setReportTarget] = useState(null);

  const messagesEndRef = useRef(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c._id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const loadInboxData = useCallback(async () => {
    setError('');
    try {
      const [convRes, reqRes] = await Promise.all([
        api.get('/chat/conversations'),
        api.get('/contact-requests'),
      ]);

      const convList = convRes.data.conversations || [];
      setConversations(convList);
      setIncomingPending(reqRes.data.incomingPending || []);
      setOutgoingPending(reqRes.data.outgoingPending || []);
      setAcceptedConnections(reqRes.data.acceptedConnections || []);

      if (!activeConversationId && convList.length > 0) {
        setActiveConversationId(convList[0]._id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load connections and chats.'
      );
    } finally {
      setIsLoadingInitial(false);
    }
  }, [activeConversationId]);

  useEffect(() => {
    loadInboxData();
  }, [loadInboxData]);

  const loadMessages = useCallback(async (conversationId) => {
    if (!conversationId) return;
    setIsLoadingMessages(true);
    setError('');
    try {
      const res = await api.get(`/chat/conversations/${conversationId}/messages`);
      setMessages(res.data.messages || []);
      setConversations((prev) =>
        prev.map((c) =>
          c._id === conversationId ? { ...c, unreadCount: 0 } : c
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load messages.');
    } finally {
      setIsLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    if (activeConversationId) {
      loadMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Socket.IO connection & real-time event listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) {
      socket.connect();
    }

    const handleNewMessage = ({ conversationId, message }) => {
      if (conversationId === activeConversationId) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === message._id)) return prev;
          return [...prev, message];
        });
        if (message.sender !== user?.id) {
          api.patch(`/chat/conversations/${conversationId}/read`).catch(() => {});
        }
      }

      setConversations((prev) => {
        const exists = prev.some((c) => c._id === conversationId);
        if (!exists) {
          loadInboxData();
          return prev;
        }
        return prev
          .map((c) => {
            if (c._id !== conversationId) return c;
            const incrementUnread =
              conversationId !== activeConversationId &&
              message.sender !== user?.id;
            return {
              ...c,
              lastMessage: message,
              updatedAt: message.createdAt,
              unreadCount: incrementUnread
                ? (c.unreadCount || 0) + 1
                : c.unreadCount,
            };
          })
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
      });
    };

    const handleMessagesRead = ({ conversationId, readAt }) => {
      if (conversationId === activeConversationId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.sender === user?.id ? { ...m, readStatus: true, readAt } : m
          )
        );
      }
    };

    const handleConnectionChange = () => {
      loadInboxData();
    };

    socket.on('chat:new_message', handleNewMessage);
    socket.on('chat:messages_read', handleMessagesRead);
    socket.on('connection:new_request', handleConnectionChange);
    socket.on('connection:updated', handleConnectionChange);

    if (activeConversationId) {
      socket.emit('chat:join_conversation', activeConversationId);
    }

    return () => {
      socket.off('chat:new_message', handleNewMessage);
      socket.off('chat:messages_read', handleMessagesRead);
      socket.off('connection:new_request', handleConnectionChange);
      socket.off('connection:updated', handleConnectionChange);
      if (activeConversationId) {
        socket.emit('chat:leave_conversation', activeConversationId);
      }
    };
  }, [activeConversationId, loadInboxData, user?.id]);

  const handleRespondRequest = async (requestId, action) => {
    setError('');
    try {
      const res = await api.patch(`/contact-requests/${requestId}/respond`, {
        action,
      });
      await loadInboxData();
      if (action === 'accept' && res.data.conversationId) {
        setActiveConversationId(res.data.conversationId);
        setActiveTab('chats');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to respond to request.');
    }
  };

  const handleCancelRequest = async (requestId) => {
    setError('');
    try {
      await api.delete(`/contact-requests/${requestId}`);
      await loadInboxData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel request.');
    }
  };

  const handleStartConversation = async (participantId) => {
    setError('');
    try {
      const res = await api.post('/chat/conversations', { participantId });
      await loadInboxData();
      setActiveConversationId(res.data.conversation._id);
      setActiveTab('chats');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start conversation.');
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    const trimmed = draftMessage.trim();
    if (!trimmed || !activeConversationId) return;
    if (trimmed.length > 2000) {
      setError('Message cannot exceed 2000 characters.');
      return;
    }

    setError('');
    setIsSending(true);
    try {
      const res = await api.post(
        `/chat/conversations/${activeConversationId}/messages`,
        { content: trimmed }
      );
      const createdMsg = res.data.message;
      setMessages((prev) => {
        if (prev.some((m) => m._id === createdMsg._id)) return prev;
        return [...prev, createdMsg];
      });
      setDraftMessage('');
      setConversations((prev) =>
        prev
          .map((c) =>
            c._id === activeConversationId
              ? { ...c, lastMessage: createdMsg, updatedAt: createdMsg.createdAt }
              : c
          )
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send message.');
    } finally {
      setIsSending(false);
    }
  };

  if (isLoadingInitial) {
    return <LoadingState fullPage message="Loading connections and messages..." />;
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#3F8178]">
          Connections &amp; Messaging
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#172B4D] sm:text-3xl">
          Flatmate Requests &amp; Chat
        </h1>
      </div>

      {error && (
        <div className="mb-5">
          <ErrorMessage message={error} onDismiss={() => setError('')} />
        </div>
      )}

      <div className="grid min-h-[600px] overflow-hidden rounded-lg border border-[#172B4D]/15 bg-white lg:grid-cols-12">
        {/* Left Column: Tabs + Lists */}
        <aside className="flex flex-col border-b border-[#172B4D]/12 lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="grid grid-cols-3 border-b border-[#172B4D]/12 bg-[#F7F6F2]/70 p-1.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('chats')}
              className={[
                'rounded px-2 py-2 transition-colors cursor-pointer',
                activeTab === 'chats'
                  ? 'bg-[#172B4D] text-[#F7F6F2]'
                  : 'text-[#172B4D]/75 hover:text-[#172B4D]',
              ].join(' ')}
            >
              Chats {totalUnread > 0 ? `(${totalUnread})` : ''}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={[
                'rounded px-2 py-2 transition-colors cursor-pointer',
                activeTab === 'requests'
                  ? 'bg-[#172B4D] text-[#F7F6F2]'
                  : 'text-[#172B4D]/75 hover:text-[#172B4D]',
              ].join(' ')}
            >
              Requests{' '}
              {incomingPending.length > 0 ? `(${incomingPending.length})` : ''}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('connections')}
              className={[
                'rounded px-2 py-2 transition-colors cursor-pointer',
                activeTab === 'connections'
                  ? 'bg-[#172B4D] text-[#F7F6F2]'
                  : 'text-[#172B4D]/75 hover:text-[#172B4D]',
              ].join(' ')}
            >
              People ({acceptedConnections.length})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            {activeTab === 'chats' && (
              <div className="space-y-1.5">
                {conversations.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#172B4D]/65">
                    No conversations yet. Accept a connection request or open one
                    from the People tab.
                  </p>
                ) : (
                  conversations.map((conv) => {
                    const peer = conv.participant;
                    const isActive = conv._id === activeConversationId;
                    const avatar = resolveMediaUrl(peer?.profilePhoto);

                    return (
                      <button
                        key={conv._id}
                        type="button"
                        onClick={() => setActiveConversationId(conv._id)}
                        className={[
                          'flex w-full items-center gap-3 rounded-md p-3 text-left transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[#3F8178]/12 ring-1 ring-[#3F8178]/35'
                            : 'hover:bg-[#F7F6F2]',
                        ].join(' ')}
                      >
                        {avatar ? (
                          <img
                            src={avatar}
                            alt={peer?.fullName}
                            className="h-10 w-10 shrink-0 rounded-md object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[#172B4D] text-xs font-semibold text-[#F7F6F2]">
                            {peer?.fullName?.slice(0, 2).toUpperCase() || 'MF'}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-[#172B4D]">
                              {peer?.fullName || 'FlatMate User'}
                            </p>
                            <span className="shrink-0 text-[10px] text-[#172B4D]/55">
                              {formatDateLabel(conv.updatedAt)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-[#172B4D]/65">
                              {conv.lastMessage?.content || 'Conversation started'}
                            </p>
                            {conv.unreadCount > 0 && (
                              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#3F8178] px-1.5 text-[10px] font-bold text-white">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'requests' && (
              <div className="space-y-5">
                <div>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#172B4D]/65">
                    Incoming Requests ({incomingPending.length})
                  </h2>
                  {incomingPending.length === 0 ? (
                    <p className="text-xs text-[#172B4D]/60">
                      No pending incoming requests.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {incomingPending.map((reqItem) => (
                        <div
                          key={reqItem._id}
                          className="rounded-md border border-[#172B4D]/12 bg-[#F7F6F2]/55 p-3"
                        >
                          <p className="text-sm font-semibold text-[#172B4D]">
                            {reqItem.sender?.fullName}
                          </p>
                          {reqItem.property && (
                            <p className="mt-0.5 text-[11px] text-[#3F8178]">
                              Regarding: {reqItem.property.title}
                            </p>
                          )}
                          {reqItem.message && (
                            <p className="mt-1.5 text-xs text-[#172B4D]/75">
                              &ldquo;{reqItem.message}&rdquo;
                            </p>
                          )}
                          <div className="mt-3 flex gap-2">
                            <Button
                              variant="teal"
                              size="sm"
                              onClick={() =>
                                handleRespondRequest(reqItem._id, 'accept')
                              }
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Accept</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handleRespondRequest(reqItem._id, 'reject')
                              }
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Reject</span>
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#172B4D]/65">
                    Sent Requests ({outgoingPending.length})
                  </h2>
                  {outgoingPending.length === 0 ? (
                    <p className="text-xs text-[#172B4D]/60">
                      No pending outgoing requests.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {outgoingPending.map((reqItem) => (
                        <div
                          key={reqItem._id}
                          className="flex items-center justify-between gap-2 rounded-md border border-[#172B4D]/10 p-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-[#172B4D]">
                              {reqItem.receiver?.fullName}
                            </p>
                            <p className="text-[11px] text-[#172B4D]/60">
                              Pending response
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCancelRequest(reqItem._id)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'connections' && (
              <div className="space-y-2">
                {acceptedConnections.length === 0 ? (
                  <p className="p-4 text-center text-xs text-[#172B4D]/65">
                    No accepted connections yet. Connect with flatmates or accept
                    an incoming request.
                  </p>
                ) : (
                  acceptedConnections.map((conn) => (
                    <div
                      key={conn.requestId}
                      className="flex items-center justify-between gap-3 rounded-md border border-[#172B4D]/12 p-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#3F8178]/12 text-[#3F8178]">
                          <UserCheck className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#172B4D]">
                            {conn.user.fullName}
                          </p>
                          <p className="text-[11px] capitalize text-[#172B4D]/60">
                            {conn.user.role}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleStartConversation(conn.user.id)}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>Chat</span>
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        {/* Right Column: Active Message Panel */}
        <div className="flex h-[600px] flex-col lg:col-span-8">
          {!activeConversation ? (
            <div className="flex flex-1 items-center justify-center p-6">
              <EmptyState
                icon={UserPlus}
                title="Select a conversation to start messaging"
                description="Choose an existing chat on the left or accept a flatmate connection request to begin."
              />
            </div>
          ) : (
            <>
              <header className="flex items-center justify-between border-b border-[#172B4D]/12 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#172B4D] text-xs font-semibold text-[#F7F6F2]">
                    {activeConversation.participant?.fullName
                      ?.slice(0, 2)
                      .toUpperCase() || 'MF'}
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#172B4D]">
                      {activeConversation.participant?.fullName || 'FlatMate User'}
                    </h2>
                    <p className="text-[11px] capitalize text-[#3F8178]">
                      Connected {activeConversation.participant?.role}
                    </p>
                  </div>
                </div>

                {activeConversation.participant?.id && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setReportTarget({
                        id: activeConversation.participant.id,
                        name: activeConversation.participant.fullName,
                      })
                    }
                  >
                    <Flag className="h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                    <span>Report</span>
                  </Button>
                )}
              </header>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#F7F6F2]/45 p-5">
                {isLoadingMessages ? (
                  <LoadingState message="Loading messages..." />
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#172B4D]/60">
                    No messages yet. Say hello to start the conversation!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.sender === user?.id;
                    return (
                      <div
                        key={msg._id}
                        className={[
                          'flex flex-col',
                          isMine ? 'items-end' : 'items-start',
                        ].join(' ')}
                      >
                        <div
                          className={[
                            'max-w-[78%] rounded-lg px-4 py-2.5 text-sm leading-relaxed',
                            isMine
                              ? 'bg-[#172B4D] text-[#F7F6F2]'
                              : 'border border-[#172B4D]/12 bg-white text-[#172B4D]',
                          ].join(' ')}
                        >
                          <p className="whitespace-pre-wrap break-words">
                            {msg.content}
                          </p>
                        </div>
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-[#172B4D]/55">
                          <span>{formatTime(msg.createdAt)}</span>
                          {isMine && (
                            <span className="inline-flex items-center gap-0.5 text-[#3F8178]">
                              {msg.readStatus ? (
                                <>
                                  <CheckCheck className="h-3 w-3" />
                                  <span>Read</span>
                                </>
                              ) : (
                                <>
                                  <Check className="h-3 w-3" />
                                  <span>Sent</span>
                                </>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-3 border-t border-[#172B4D]/12 bg-white px-4 py-3"
              >
                <input
                  type="text"
                  maxLength={2000}
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  placeholder="Write a message..."
                  aria-label="Write a message"
                  className="flex-1 rounded-md border border-[#172B4D]/20 bg-[#F7F6F2]/40 px-3.5 py-2.5 text-sm text-[#172B4D] focus:border-[#3F8178] focus:bg-white focus:outline-none"
                />
                <Button
                  type="submit"
                  variant="teal"
                  disabled={!draftMessage.trim() || isSending}
                  isLoading={isSending}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Send</span>
                </Button>
              </form>
            </>
          )}
        </div>
      </div>

      <ReportModal
        isOpen={Boolean(reportTarget)}
        targetType="user"
        targetId={reportTarget?.id}
        targetLabel={reportTarget?.name || 'this user'}
        onClose={() => setReportTarget(null)}
      />
    </section>
  );
}

export default MessagesPage;
