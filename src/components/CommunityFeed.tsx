"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Submission } from "@/lib/types";
import { requestJson } from "@/lib/client-request";

export function CommunityFeed() {
  const [items, setItems] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [voted, setVoted] = useState<Set<string>>(new Set());
  const [loadError, setLoadError] = useState(false);
  const [voteError, setVoteError] = useState("");
  const [pending, setPending] = useState<Set<string>>(new Set());
  const pendingVotes = useRef(new Set<string>());

  const loadFeed = useCallback((signal?: AbortSignal) => {
    return requestJson<{ submissions: Submission[] }>("/api/submissions", { signal })
      .then((data) => {
        if (!Array.isArray(data.submissions)) {
          throw new Error("Invalid feed");
        }
        if (!signal?.aborted) {
          setItems(data.submissions);
        }
      })
      .catch(() => {
        if (!signal?.aborted) {
          setLoadError(true);
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setLoading(false);
        }
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadFeed(controller.signal);
    return () => controller.abort();
  }, [loadFeed]);

  async function vote(id: string) {
    if (voted.has(id) || pendingVotes.current.has(id)) return;
    pendingVotes.current.add(id);
    setPending(new Set(pendingVotes.current));
    setVoteError("");
    try {
      const data = await requestJson<{ submission: Submission }>("/api/submissions/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (data.submission?.id !== id || !Number.isFinite(data.submission.votes)) {
        throw new Error("Invalid vote result");
      }
      setItems((list) => list.map((item) => (
        item.id === id ? { ...item, votes: data.submission.votes } : item
      )));
      setVoted((current) => new Set(current).add(id));
    } catch {
      setVoteError("点赞未保存，请稍后重试。");
    } finally {
      pendingVotes.current.delete(id);
      setPending(new Set(pendingVotes.current));
    }
  }

  if (loadError) {
    return (
      <div role="alert" className="border border-[var(--color-border)] p-6">
        <p>暂时无法加载投稿，请检查网络后重试。</p>
        <button onClick={() => {
          setLoading(true);
          setLoadError(false);
          void loadFeed();
        }} className="btn-primary mt-4">
          重新加载
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-36 animate-pulse bg-white/[0.03]" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[var(--color-border)] p-12 text-center">
        <p className="text-4xl">🌱</p>
        <p className="mt-4 text-[var(--color-muted)]">
          还没有人投稿。成为第一个为军团添砖加瓦的人！
        </p>
        <Link href="/submit" className="btn-primary mt-6">
          ✨ 去投稿
        </Link>
      </div>
    );
  }

  return (
    <>
      {voteError && <p role="status" className="mb-4 text-sm">{voteError}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((it) => (
          <div key={it.id} className="card flex gap-4 p-5">
            <button
              disabled={voted.has(it.id) || pending.has(it.id)}
              aria-pressed={voted.has(it.id)}
              onClick={() => vote(it.id)}
              className={`flex h-fit flex-col items-center rounded-xl border px-3 py-2 text-sm transition ${
                voted.has(it.id)
                  ? "border-[var(--color-brand)] bg-[var(--color-brand)]/15 text-white"
                  : "border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-brand)]/60 hover:text-white"
              }`}
              aria-label={`${pending.has(it.id) ? "正在保存点赞" : voted.has(it.id) ? "已点赞" : "点赞"}：${it.name}`}
            >
              <span className="text-base leading-none">▲</span>
              <span className="mt-1 font-semibold">{it.votes}</span>
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="chip">
                  {it.kind === "tool" ? "🔧 工具" : "📚 资源"}
                </span>
                <span className="text-xs text-[var(--color-muted)]">
                  {new Date(it.createdAt).toLocaleDateString("zh-CN")}
                </span>
              </div>
              <a
                href={it.url}
                target="_blank"
                rel="ugc nofollow noopener noreferrer"
                className="mt-2 block font-semibold hover:brand-text"
              >
                {it.name} ↗
              </a>
              <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted)]">
                {it.description}
              </p>
              <p className="mt-2 text-xs text-[var(--color-muted)]">
                由 {it.submittedBy} 推荐
              </p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
