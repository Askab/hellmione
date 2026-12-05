import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import Avatar from '../../components/Avatar';
import { sanitizeInlineHtml } from '../../utils/sanitizeHtml';
import Composer from './Composer';
import { typingText } from './conversationReducer';
import MemberList from './MemberList';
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
  const { markReadLocally } = useGroups();
  const [replyTo, setReplyTo] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const { status, group, messages, typing, remove } = conversation;

  useEffect(() => {
    if (status === 'ready') markReadLocally(groupId);
  }, [status, groupId, markReadLocally]);

  const startReply = useCallback((message) => {
    setEditing(null);
    setReplyTo(message);
  }, []);

  // Editing works on the message's plain text
  const startEdit = useCallback((message) => {
    const element = document.createElement('div');
    element.innerHTML = message.html.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>\s*<p>/gi, '\n\n');
    setReplyTo(null);
    setEditing({ id: message.id, text: element.textContent ?? '' });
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

  const typingLine = typingText(typing);

  return (
    <>
      <main className="app-chat" aria-labelledby="chat-title">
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
        </header>

        {error && <p className="error-message chat-error" role="alert">{error}</p>}

        <MessageList
          messages={messages}
          hasMore={conversation.hasMore}
          loadingOlder={conversation.loadingOlder}
          onLoadOlder={conversation.loadOlder}
          onReply={startReply}
          onEdit={startEdit}
          onDelete={handleDelete}
        />

        <p className="typing-indicator" aria-live="polite">{typingLine}</p>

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
        />
      </main>

      <MemberList members={group.members} />
    </>
  );
}
