import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  MessageSquare,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { messageService } from '../services/messageService.js';
import { userService } from '../services/userService.js';
import { getErrorMessage } from '../services/api.js';
import Avatar from '../components/Avatar.jsx';
import { Button, IconButton, Input, Modal, Skeleton, Spinner } from '../components/ui.jsx';
import { cn, timeAgo } from '../utils/format.js';
import { format } from 'date-fns';

const ConversationRow = ({ conversation, active, online, onClick }) => {
  const participant = conversation.participant;
  const last = conversation.lastMessage;
  const preview = last?.text || 'Start a conversation';

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition',
        active
          ? 'bg-brand-500/10 dark:bg-brand-500/15'
          : 'hover:bg-slate-100 dark:hover:bg-white/5',
      )}
    >
      <Avatar user={participant} size="md" online={Boolean(online)} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              'truncate text-sm font-semibold',
              active ? 'text-brand-700 dark:text-brand-200' : 'text-slate-900 dark:text-white',
            )}
          >
            {participant?.name}
          </p>
          <span className="shrink-0 text-[10px] text-slate-400">
            {conversation.lastMessageAt ? timeAgo(conversation.lastMessageAt) : ''}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              'truncate text-xs',
              conversation.unreadCount
                ? 'font-medium text-slate-700 dark:text-slate-200'
                : 'text-slate-500 dark:text-slate-400',
            )}
          >
            {last?.sender &&
            String(last.sender?._id || last.sender) === String(conversation.meId)
              ? 'You: '
              : ''}
            {preview}
          </p>
          {conversation.unreadCount ? (
            <span className="grid min-w-[18px] shrink-0 place-items-center rounded-full bg-brand-500 px-1 text-[10px] font-bold leading-[18px] text-white">
              {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
            </span>
          ) : null}
        </div>
      </div>
    </button>
  );
};

const Messages = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const { socket, refreshCounts } = useSocket();

  const selectedId = conversationId || '';
  const selectedRef = useRef(selectedId);
  const conversationsRef = useRef([]);
  const bottomRef = useRef(null);

  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [filter, setFilter] = useState('');
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [sending, setSending] = useState(false);
  const [typingName, setTypingName] = useState('');
  const [online, setOnline] = useState({});
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [startingWith, setStartingWith] = useState(null);

  const debouncedUserQuery = useDebounce(userQuery, 350);

  useEffect(() => {
    selectedRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  const fetchConversations = useCallback(async () => {
    try {
      const data = await messageService.conversations();
      setConversations(
        (data.conversations || []).map((conversation) => ({
          ...conversation,
          meId: me?._id,
          unreadCount: conversation.id === selectedRef.current ? 0 : conversation.unreadCount,
        })),
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoadingConversations(false);
    }
  }, [me?._id]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!selectedId) {
      setMessages([]);
      return;
    }

    let active = true;
    setLoadingMessages(true);
    messageService
      .messages(selectedId)
      .then((data) => {
        if (!active) return;
        setMessages(data.messages || []);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    const conversation = conversationsRef.current.find((item) => item.id === selectedId);
    if (conversation?.unreadCount) {
      setConversations((current) =>
        current.map((item) => (item.id === selectedId ? { ...item, unreadCount: 0 } : item)),
      );
    }
    messageService.markRead(selectedId).then(() => refreshCounts()).catch(() => {});
    socket?.emit('chat:join', selectedId);
    socket?.emit('chat:seen', { conversationId: selectedId });

    return () => {
      active = false;
    };
  }, [selectedId, socket, refreshCounts]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleMessage = (message) => {
      const conversationIdOfMessage = message.conversation;
      const isActive = conversationIdOfMessage === selectedRef.current;
      const fromMe = String(message.sender?._id) === String(me?._id);

      setConversations((current) => {
        const target = current.find((item) => item.id === conversationIdOfMessage);
        if (!target) {
          fetchConversations();
          return current;
        }
        const rest = current.filter((item) => item.id !== conversationIdOfMessage);
        return [
          {
            ...target,
            lastMessage: message,
            lastMessageAt: message.createdAt,
            unreadCount:
              isActive || fromMe
                ? 0
                : (target.unreadCount || 0) + 1,
          },
          ...rest,
        ];
      });

      if (isActive) {
        setMessages((current) =>
          current.some((item) => item._id === message._id) ? current : [...current, message],
        );
        setTypingName('');
        if (!fromMe) {
          socket.emit('chat:seen', { conversationId: conversationIdOfMessage });
          messageService
            .markRead(conversationIdOfMessage)
            .then(() => refreshCounts())
            .catch(() => {});
        }
      }
    };

    const handleTyping = ({ conversationId: id, isTyping, name }) => {
      if (id !== selectedRef.current) return;
      setTypingName(isTyping ? name : '');
    };

    const handleSeen = ({ conversationId: id, userId }) => {
      if (id !== selectedRef.current) return;
      setMessages((current) =>
        current.map((message) => {
          const readBy = Array.isArray(message.readBy) ? message.readBy : [];
          if (readBy.some((reader) => String(reader) === String(userId))) return message;
          return { ...message, readBy: [...readBy, userId] };
        }),
      );
    };

    const handlePresence = ({ userId, online: isOnline, lastSeen }) => {
      setOnline((current) => ({ ...current, [userId]: isOnline }));
      if (lastSeen) {
        setConversations((current) =>
          current.map((conversation) =>
            String(conversation.participant?._id) === String(userId)
              ? { ...conversation, participant: { ...conversation.participant, lastSeen } }
              : conversation,
          ),
        );
      }
    };

    const handlePresenceInit = ({ userIds = [] }) => {
      setOnline(Object.fromEntries(userIds.map((id) => [id, true])));
    };

    const handleConversationUpdated = () => {
      fetchConversations();
    };

    socket.on('chat:message', handleMessage);
    socket.on('chat:typing', handleTyping);
    socket.on('chat:seen', handleSeen);
    socket.on('presence:update', handlePresence);
    socket.on('presence:init', handlePresenceInit);
    socket.on('chat:conversation-updated', handleConversationUpdated);
    socket.emit('presence:list');

    return () => {
      socket.off('chat:message', handleMessage);
      socket.off('chat:typing', handleTyping);
      socket.off('chat:seen', handleSeen);
      socket.off('presence:update', handlePresence);
      socket.off('presence:init', handlePresenceInit);
      socket.off('chat:conversation-updated', handleConversationUpdated);
    };
  }, [socket, me?._id, fetchConversations, refreshCounts]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, typingName]);

  useEffect(() => {
    if (!newChatOpen) return undefined;
    const term = debouncedUserQuery.trim();
    if (!term) {
      setUserResults([]);
      return undefined;
    }
    let active = true;
    setSearchingUsers(true);
    userService
      .search(term, 8)
      .then((data) => {
        if (active) setUserResults(data.users || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSearchingUsers(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedUserQuery, newChatOpen]);

  useEffect(() => {
    if (!socket || !selectedId) return undefined;
    if (!messageText.trim()) return undefined;
    socket.emit('chat:typing', { conversationId: selectedId, isTyping: true });
    const timer = setTimeout(() => {
      socket.emit('chat:typing', { conversationId: selectedId, isTyping: false });
    }, 1500);
    return () => clearTimeout(timer);
  }, [messageText, selectedId, socket]);

  const selectedConversation = conversations.find((item) => item.id === selectedId);
  const participant = selectedConversation?.participant;
  const isOnline = participant ? Boolean(online[participant._id]) : false;

  const filteredConversations = conversations.filter((conversation) => {
    const term = filter.trim().toLowerCase();
    if (!term) return true;
    return (
      conversation.participant?.name?.toLowerCase().includes(term) ||
      conversation.participant?.username?.toLowerCase().includes(term)
    );
  });

  const openConversation = (id) => {
    navigate(`/messages/${id}`);
  };

  const startConversation = async (person) => {
    setStartingWith(person._id);
    try {
      const data = await messageService.start(person._id);
      const conversation = { ...data.conversation, meId: me?._id };
      setConversations((current) => {
        if (current.some((item) => item.id === conversation.id)) return current;
        return [conversation, ...current];
      });
      setNewChatOpen(false);
      setUserQuery('');
      setUserResults([]);
      navigate(`/messages/${conversation.id}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setStartingWith(null);
    }
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    const text = messageText.trim();
    if (!text || !selectedId || sending) return;

    setSending(true);
    setMessageText('');
    socket?.emit('chat:typing', { conversationId: selectedId, isTyping: false });

    if (socket?.connected) {
      socket.emit('chat:message', { conversationId: selectedId, text }, (response) => {
        setSending(false);
        if (!response?.ok) {
          toast.error(response?.error || 'Could not send message');
          setMessageText(text);
        }
      });
    } else {
      try {
        const data = await messageService.send(selectedId, text);
        setMessages((current) =>
          current.some((item) => item._id === data.message._id)
            ? current
            : [...current, data.message],
        );
      } catch (error) {
        toast.error(getErrorMessage(error));
        setMessageText(text);
      } finally {
        setSending(false);
      }
    }
  };

  const listVisible = !selectedId;

  return (
    <div className="px-0 sm:px-0">
      <div className="card flex h-[calc(100dvh-9.5rem)] min-h-[520px] overflow-hidden lg:h-[calc(100dvh-7rem)]">
        <aside
          className={cn(
            'w-full shrink-0 flex-col border-r border-slate-100 dark:border-white/10 md:flex md:w-80',
            listVisible ? 'flex' : 'hidden',
          )}
        >
          <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">Messages</h1>
              <p className="text-[11px] text-slate-400">Private, real-time conversations</p>
            </div>
            <IconButton
              label="Start a new conversation"
              onClick={() => setNewChatOpen(true)}
              className="bg-brand-500/10 text-brand-600 hover:bg-brand-500/20 dark:text-brand-300"
            >
              <Plus className="h-5 w-5" />
            </IconButton>
          </div>

          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Search conversations"
                className="input-field h-9 rounded-full pl-9 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-3">
            {loadingConversations ? (
              <div className="space-y-2 p-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Skeleton className="h-11 w-11 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-3 w-28" />
                      <Skeleton className="h-2.5 w-40" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300">
                  {conversations.length ? 'No matches' : 'No conversations yet'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {conversations.length
                    ? 'Try another name.'
                    : 'Start a chat with someone you follow.'}
                </p>
                {!conversations.length ? (
                  <Button size="sm" className="mt-3" onClick={() => setNewChatOpen(true)}>
                    <Plus className="h-4 w-4" /> New message
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="space-y-1">
                {filteredConversations.map((conversation) => (
                  <ConversationRow
                    key={conversation.id}
                    conversation={conversation}
                    active={conversation.id === selectedId}
                    online={online[conversation.participant?._id]}
                    onClick={() => openConversation(conversation.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </aside>

        <section className={cn('min-w-0 flex-1 flex-col md:flex', listVisible ? 'hidden' : 'flex')}>
          {!selectedId ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-500/10 text-brand-500">
                <MessageSquare className="h-8 w-8" />
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Your messages
              </h2>
              <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">
                Choose a conversation or start a new one to send a private message in real time.
              </p>
              <Button onClick={() => setNewChatOpen(true)}>
                <Plus className="h-4 w-4" /> New message
              </Button>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-slate-100 px-3 py-2.5 dark:border-white/10 sm:px-4">
                <IconButton
                  label="Back to conversations"
                  className="md:hidden"
                  onClick={() => navigate('/messages')}
                >
                  <ArrowLeft className="h-5 w-5" />
                </IconButton>
                <Avatar user={participant} size="sm" online={isOnline} link />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/u/${participant?.username}`}
                    className="truncate text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
                  >
                    {participant?.name}
                  </Link>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {typingName ? (
                      <span className="font-medium text-brand-500">{typingName} is typing…</span>
                    ) : isOnline ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
                      </span>
                    ) : (
                      `Last seen ${participant?.lastSeen ? timeAgo(participant.lastSeen) : 'recently'}`
                    )}
                  </p>
                </div>
                <Link to={`/u/${participant?.username}`}>
                  <Button variant="ghost" size="sm">
                    View profile
                  </Button>
                </Link>
              </header>

              <div className="flex-1 space-y-2 overflow-y-auto bg-slate-50/60 px-3 py-4 dark:bg-slate-950/30 sm:px-5">
                {loadingMessages ? (
                  <div className="flex h-full items-center justify-center">
                    <Spinner className="h-6 w-6" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                    <Avatar user={participant} size="lg" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      Say hello to {participant?.name?.split(' ')[0]}
                    </p>
                    <p className="text-xs text-slate-400">This is the beginning of your conversation.</p>
                  </div>
                ) : (
                  messages.map((message, index) => {
                    const mine = String(message.sender?._id) === String(me?._id);
                    const previous = messages[index - 1];
                    const showAvatar =
                      !mine && String(previous?.sender?._id) !== String(message.sender?._id);
                    const otherRead = message.readBy?.some(
                      (reader) => String(reader) === String(participant?._id),
                    );

                    return (
                      <div
                        key={message._id}
                        className={cn('flex items-end gap-2', mine ? 'justify-end' : 'justify-start')}
                      >
                        {!mine ? (
                          <div className="w-7 shrink-0">
                            {showAvatar ? <Avatar user={message.sender} size="xs" /> : null}
                          </div>
                        ) : null}
                        <div
                          className={cn(
                            'max-w-[78%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[70%]',
                            mine
                              ? 'rounded-br-md bg-gradient-to-br from-brand-500 to-indigo-500 text-white'
                              : 'rounded-bl-md bg-white text-slate-800 dark:bg-white/10 dark:text-slate-100',
                          )}
                        >
                          <p className="whitespace-pre-wrap break-words">{message.text}</p>
                          <div
                            className={cn(
                              'mt-1 flex items-center justify-end gap-1 text-[10px]',
                              mine ? 'text-white/70' : 'text-slate-400',
                            )}
                          >
                            <span>{format(new Date(message.createdAt), 'h:mm a')}</span>
                            {mine ? (
                              otherRead ? (
                                <CheckCheck className="h-3.5 w-3.5" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {typingName ? (
                  <div className="flex items-end gap-2">
                    <Avatar user={participant} size="xs" />
                    <div className="rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 dark:bg-white/10">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                      </span>
                    </div>
                  </div>
                ) : null}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={sendMessage}
                className="flex items-end gap-2 border-t border-slate-100 px-3 py-3 dark:border-white/10 sm:px-4"
              >
                <input
                  value={messageText}
                  onChange={(event) => setMessageText(event.target.value.slice(0, 2000))}
                  placeholder="Write a message…"
                  aria-label="Message"
                  className="input-field h-11 rounded-full"
                />
                <Button
                  type="submit"
                  size="md"
                  loading={sending}
                  disabled={!messageText.trim()}
                  className="h-11 w-11 shrink-0 rounded-full px-0"
                  aria-label="Send message"
                >
                  {!sending ? <Send className="h-4 w-4" /> : null}
                </Button>
              </form>
            </>
          )}
        </section>
      </div>

      <Modal
        open={newChatOpen}
        onClose={() => {
          setNewChatOpen(false);
          setUserQuery('');
          setUserResults([]);
        }}
        title="New message"
        description="Search for someone to start a private conversation."
      >
        <div className="space-y-4">
          <Input
            placeholder="Search by name or username"
            value={userQuery}
            onChange={(event) => setUserQuery(event.target.value)}
            icon={Search}
            autoFocus
          />

          <div className="min-h-[120px]">
            {searchingUsers ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : userQuery.trim() && userResults.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No people found for “{userQuery.trim()}”
              </p>
            ) : (
              <div className="space-y-1">
                {userResults.map((person) => (
                  <div
                    key={person._id}
                    className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-100 dark:hover:bg-white/5"
                  >
                    <Avatar user={person} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {person.name}
                      </p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        @{person.username}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      loading={startingWith === person._id}
                      onClick={() => startConversation(person)}
                    >
                      Message
                    </Button>
                  </div>
                ))}
                {!userQuery.trim() ? (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Type a name to find people.
                  </p>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Messages;
