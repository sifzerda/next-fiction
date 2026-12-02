"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

function CommentList() {
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const page = pathname.split('/')[1] || 'home'; // default to "home" if "/"

  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let pending = [];
    setLoading(true);
    setError(false);
    setComments([]);

    function onCreated(event) {
      const comment = event.detail;
      if (comment.page !== page) return;
      pending = [comment, ...pending];
      setComments((current) => [comment, ...current.filter((item) => item.id !== comment.id)]);
    }

    async function fetchComments() {
      try {
        const res = await fetch(`/api/comments?page=${encodeURIComponent(page)}`, { signal: controller.signal });
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (active) setComments([...pending, ...data.filter((item) => !pending.some((comment) => comment.id === item.id))]);
      } catch (error) {
        if (active && error.name !== 'AbortError') setError(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    window.addEventListener('comment-created', onCreated);
    fetchComments();
    return () => {
      active = false;
      controller.abort();
      window.removeEventListener('comment-created', onCreated);
    };
  }, [page]);

  if (loading) return <p>Loading comments...</p>;

  return (
    <div className="space-y-4 mt-6">
      <h2 className="text-xl font-semibold">Comments</h2>
      {error && <p>Unable to load comments.</p>}
      {!error && comments.length === 0 && <p>No comments yet.</p>}
      {comments.map((comment) => (
        <div
          key={comment.id}
          className="bg-white text-gray-800 p-3 rounded-lg shadow-md border border-gray-400"
        >
          <div className="flex justify-between text-sm text-gray-500 font-mono mb-1">
            <span>{comment.user?.username || 'Anonymous'}</span>
            <span>{new Date(comment.createdAt).toLocaleString()}</span>
          </div>
          <p className="text-sm leading-relaxed">{comment.content}</p>
        </div>
      ))}
    </div>
  );
}

export default CommentList;
