import React, { useState } from 'react';
import { Send, Pencil, Trash2, MessageSquare } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatRelativeTime } from '../../lib/utils';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { Textarea } from '../ui/Input';

export function TaskComments({ taskId, canModerate = false }) {
  const { comments, currentUser, getUserById, addComment, updateComment, deleteComment } = useApp();
  const [newText, setNewText] = useState('');
  const [posting, setPosting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');

  const taskComments = comments
    .filter((c) => c.taskId === taskId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const handlePost = async (e) => {
    e.preventDefault();
    if (!newText.trim() || posting) return;
    setPosting(true);
    try {
      await addComment(taskId, newText);
      setNewText('');
    } finally {
      setPosting(false);
    }
  };

  const handleSaveEdit = async (commentId) => {
    if (!editingText.trim()) return;
    try {
      await updateComment(commentId, editingText);
      setEditingId(null);
      setEditingText('');
    } catch {
      // Keep editor open so the user doesn't lose unsaved text
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-slate-400" />
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Comments ({taskComments.length})
        </h4>
      </div>

      {/* Existing comments */}
      {taskComments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs text-slate-500">
          No comments yet. Start the discussion below.
        </div>
      ) : (
        <div className="space-y-3">
          {taskComments.map((comment) => {
            const author = getUserById(comment.authorId);
            const isAuthor = comment.authorId === currentUser?.id;
            const isEditing = editingId === comment.id;

            return (
              <div
                key={comment.id}
                className="rounded-lg border border-slate-200 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar user={author} size="sm" showTitle={false} />
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-navy-900">
                        {author?.fullName || 'Former Member'}
                      </span>
                      <span className="ml-2 text-[11px] text-slate-400 tabular-nums">
                        {formatRelativeTime(comment.createdAt)}
                        {comment.isEdited && ' · edited'}
                      </span>
                    </div>
                  </div>

                  {(isAuthor || canModerate) && !isEditing && (
                    <div className="flex items-center gap-0.5 shrink-0">
                      {isAuthor && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(comment.id);
                            setEditingText(comment.content);
                          }}
                          title="Edit comment"
                          aria-label="Edit comment"
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-navy-700 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteComment(comment.id)}
                        title="Delete comment"
                        aria-label="Delete comment"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2.5 space-y-2">
                    <Textarea
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      rows={2}
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(null);
                          setEditingText('');
                        }}
                      >
                        Cancel
                      </Button>
                      <Button size="sm" onClick={() => handleSaveEdit(comment.id)}>
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {comment.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handlePost} className="flex items-start gap-2.5 pt-1">
        <Avatar user={currentUser} size="md" showTitle={false} className="mt-0.5" />
        <div className="flex-1 space-y-2">
          <Textarea
            placeholder="Write a comment or update for the team..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                handlePost(e);
              }
            }}
            rows={2}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              Tip: Press Ctrl+Enter to post
            </span>
            <Button type="submit" size="sm" disabled={!newText.trim() || posting}>
              <Send className="h-3.5 w-3.5" />
              {posting ? 'Posting...' : 'Post Comment'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
