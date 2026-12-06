import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '../../auth/useAuth';
import Avatar from '../../components/Avatar';
import { sanitizeInlineHtml } from '../../utils/sanitizeHtml';
import CallButton from '../call/CallButton';
import CallPanel from '../call/CallPanel';
import { useCall } from '../call/useCall';
import { deleteAttachment } from '../../api/attachments';
import { useAttachmentUploads } from './attachments/useAttachmentUploads';
import Composer from './Composer';
import GroupSettingsButton from '../groups/GroupSettingsButton';
import GroupFilesButton from './files/GroupFilesButton';
import PinnedMessagesButton from './pins/PinnedMessagesButton';
import MessageSearchBox from './search/MessageSearchBox';
import SearchResultsPanel from './search/SearchResultsPanel';
import { useMessageSearch } from './search/useMessageSearch';
import { MentionContext } from './mentions/MentionContext';
import { firstUnreadId, typingText } from './conversationReducer';
import MemberList from './MemberList';
import MessageContextMenu from './MessageContextMenu';
import { messageToPlainText } from './messageText';
import ReactionPicker from './ReactionPicker';
import { useFrequentReactions } from './useFrequentReactions';
import MessageList from './MessageList';
import { useConversation } from './useConversation';
import { useGroups } from './useGroups';
import './ChatView.css';

// The open conversation (/groups/:groupId). Keyed by group id, so switching resets it.
export default function ChatView() {
  const { groupId } = useParams();
  return <Conversation key={groupId} groupId={Number(groupId)} />;
}

function Conversation({ groupId }) {
  const conversation = useConversation(groupId);
  const { user } = useAuth();
  const { markReadLocally } = useGroups();
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [menu, setMenu] = useState(null); // { message, position }
  const [reactionPicker, setReactionPicker] = useState(null); // { message, anchor }
  const quickReactions = useFrequentReactions();
  const reloadQuickReactions = quickReactions.reload;
  const { error: callError, clearError: clearCallError } = useCall();
  const attachments = useAttachmentUploads();
  const [dropping, setDropping] = useState(false);
  const dragDepth = useRef(0);

  const { status, group, messages, typing, remove, react, setPinned, jumpTo } = conversation;
  const newMessagesFromId = useMemo(
    () => firstUnreadId({ messages, unreadSince: conversation.unreadSince, meId: conversation.meId, hasMore: conversation.hasMore }),
    [messages, conversation.unreadSince, conversation.meId, conversation.hasMore],
  );
  const members = useMemo(() => group?.members ?? [], [group]);
  const [searchText, setSearchText] = useState('');
  const search = useMessageSearch(groupId, members);
  const mentionContext = useMemo(() => ({ membersById: new Map(members.map((member) => [member.id, member])), meId: user?.id ?? null }), [members, user]);
  const mentionTargets = useMemo(() => ({ members, groupChat: group?.type === 'group' }), [members, group]);
  const navigate = useNavigate();

  // Removed from the group (or left it in another tab)
  useEffect(() => {
    if (conversation.removed) {
      navigate('/', { replace: true, state: { notice: `You are no longer a member of ${group?.name ?? 'this group'}.` } });
    }
  }, [conversation.removed, group, navigate]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 2000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (status === 'ready') markReadLocally(groupId);
  }, [status, groupId, markReadLocally]);

  const startReply = useCallback((message) => {
    setEditing(null);
    setReplyTo(message);
  }, []);

  const startEdit = useCallback((message) => {
    setReplyTo(null);
    setEditing({ id: message.id, html: message.html });
  }, []);

  const handleDelete = useCallback(
    async (message) => {
      if (!window.confirm('Delete this message?')) return;
      setError('');
      try {
        await remove(message.id);
      } catch {
        setError('Could not delete the message.');
      }
    },
    [remove],
  );

  const toggleReaction = useCallback(
    async (message, emoji) => {
      setError('');
      try {
        await react(message.id, emoji);
        reloadQuickReactions();
      } catch {
        setError('Could not update the reaction.');
      }
    },
    [react, reloadQuickReactions],
  );

  const togglePin = useCallback(
    async (message) => {
      setError('');
      try {
        await setPinned(message.id, !message.pinned);
        setNotice(message.pinned ? 'Message unpinned.' : 'Message pinned.');
      } catch {
        setError('Could not pin the message.');
      }
    },
    [setPinned],
  );

  const copyText = useCallback(async (message) => {
    try {
      await navigator.clipboard.writeText(messageToPlainText(message.html));
      setNotice('Copied to clipboard.');
    } catch {
      setError('Could not copy the text.');
    }
  }, []);

  const openMenu = useCallback((message, position) => {
    if (message.type === 'message') setMenu({ message, position });
  }, []);

  const jumpToMessage = useCallback(
    async (message) => {
      setError('');
      const shown = await jumpTo(message.id).catch(() => false);
      if (!shown) setError('This message is no longer available.');
    },
    [jumpTo],
  );

  const unpinMessage = useCallback((message) => setPinned(message.id, false), [setPinned]);

  const removeAttachment = useCallback(async (message, file) => {
    if (!window.confirm(`Delete ${file.name}?`)) return;
    setError('');
    try {
      // The updated (or deleted) message arrives as a realtime event
      await deleteAttachment(message.id, file.id);
    } catch {
      setError('Could not delete the attachment.');
    }
  }, []);

  const openReactionPicker = useCallback((message, anchor) => setReactionPicker({ message, anchor }), []);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeReactionPicker = useCallback(() => setReactionPicker(null), []);

  const editLast = useCallback(() => {
    const own = [...messages].reverse().find((message) => message.is_own && message.type === 'message');
    if (own) startEdit(own);
  }, [messages, startEdit]);

  if (status === 'loading') {
    return <main className="app-chat"><p className="message-list__hint" role="status">Loading conversation…</p></main>;
  }

  if (status === 'error') {
    return (
      <main className="app-chat">
        <p className="message-list__hint" role="alert">This conversation could not be loaded.</p>
      </main>
    );
  }

  const typingLine = typingText(typing, user?.id);

  return (
    <>
      <main
        className="app-chat"
        aria-labelledby="chat-title"
        // Drop files anywhere on the conversation to attach them
        onDragEnter={(event) => {
          if (editing || !event.dataTransfer?.types?.includes('Files')) return;
          event.preventDefault();
          dragDepth.current += 1;
          setDropping(true);
        }}
        onDragOver={(event) => {
          if (!editing && event.dataTransfer?.types?.includes('Files')) event.preventDefault();
        }}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDropping(false);
        }}
        onDrop={(event) => {
          if (!event.dataTransfer?.files?.length) return;
          event.preventDefault();
          dragDepth.current = 0;
          setDropping(false);
          if (!editing) attachments.add(event.dataTransfer.files);
        }}
      >
        {dropping && (
          <div className="drop-zone" aria-hidden="true">
            Drop files to send them
          </div>
        )}
        <header className="chat-header">
          <Avatar user={{ name: group.name, avatar_url: group.avatar_url }} size={44} />
          <div className="chat-header__text">
            <h1
              id="chat-title"
              className="chat-header__name"
              dangerouslySetInnerHTML={{ __html: sanitizeInlineHtml(group.name_html) }}
            />
            {group.title && <p className="chat-header__title">{group.title}</p>}
          </div>
          <div className="chat-header__actions">
            <PinnedMessagesButton groupId={groupId} onJump={jumpToMessage} onUnpin={unpinMessage} />
            <GroupFilesButton groupId={groupId} groupName={group.name} />
            <CallButton groupId={groupId} />
            <GroupSettingsButton group={group} userId={user?.id} onLeft={() => navigate('/')} />
            <MessageSearchBox
              members={members}
              value={searchText}
              onChange={setSearchText}
              onSearch={search.search}
              onClear={() => {
                setSearchText('');
                search.close();
              }}
            />
          </div>
        </header>

        <CallPanel groupId={groupId} members={group.members} />
        {callError && (
          <p className="error-message chat-error" role="alert">
            {callError}{' '}
            <button type="button" className="link-button" onClick={clearCallError}>Dismiss</button>
          </p>
        )}

        {error && <p className="error-message chat-error" role="alert">{error}</p>}
        <p className="chat-notice" role="status">{notice}</p>

        <MentionContext value={mentionContext}>
        <MessageList
          messages={messages}
          hasMore={conversation.hasMore}
          loadingOlder={conversation.loadingOlder}
          onLoadOlder={conversation.loadOlder}
          onReply={startReply}
          onOpenMenu={openMenu}
          onAddReaction={openReactionPicker}
          onToggleReaction={toggleReaction}
          onRemoveAttachment={removeAttachment}
          hasNewer={conversation.hasNewer}
          loadingNewer={conversation.loadingNewer}
          onLoadNewer={conversation.loadNewer}
          jump={conversation.jump}
          newMessagesFromId={newMessagesFromId}
        />
        </MentionContext>

        <p className="typing-indicator" aria-live="polite">{typingLine}</p>

        {conversation.hasNewer && (
          <div className="jump-to-present">
            <span>You're viewing older messages</span>
            <button type="button" onClick={() => conversation.jumpToPresent().catch(() => setError('Could not load the latest messages.'))}>
              Jump to present
            </button>
          </div>
        )}

        <Composer
          key={editing ? `edit-${editing.id}` : 'new'}
          replyTo={replyTo}
          editing={editing}
          onCancel={() => {
            setReplyTo(null);
            setEditing(null);
          }}
          onSend={conversation.send}
          onSaveEdit={conversation.edit}
          onEditLast={editLast}
          onTyping={conversation.notifyTyping}
          attachments={attachments}
          mentions={mentionTargets}
        />
      </main>

      {search.open ? (
        <SearchResultsPanel search={search} onJump={jumpToMessage} />
      ) : (
        <MemberList members={group.members} typingUserIds={Object.keys(typing).map(Number)} />
      )}

      {menu && (
        <MessageContextMenu
          message={menu.message}
          position={menu.position}
          quickEmojis={quickReactions.emojis}
          onClose={closeMenu}
          onReact={toggleReaction}
          onEdit={startEdit}
          onReply={startReply}
          onPin={togglePin}
          onCopy={copyText}
          onDelete={handleDelete}
        />
      )}

      {reactionPicker && (
        <ReactionPicker
          anchor={reactionPicker.anchor}
          onClose={closeReactionPicker}
          onPick={(emoji) => toggleReaction(reactionPicker.message, emoji)}
        />
      )}
    </>
  );
}
