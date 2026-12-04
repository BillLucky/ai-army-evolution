/** 统一处理 HTTP 失败；fetch 本身不会因 429 或 500 而 reject。 */
export async function requestJson<T>(
  url: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(
      response.status === 429
        ? "操作过于频繁，请稍后重试。"
        : "请求未完成，请稍后重试。",
    );
  }
  return response.json() as Promise<T>;
}
