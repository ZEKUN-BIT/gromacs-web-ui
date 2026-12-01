import { Fragment, useState } from "react";

const roles = { user: "你", assistant: "助手", system: "系统" };
const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const heading = /^ {0,3}(#{1,6})\s+(.+)$/;
const list = /^ {0,3}(?:([-+*])|(\d{1,9})[.)])\s+(.+)$/;
const quote = /^ {0,3}> ?(.*)$/;

function CopyControl({ value, label }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function copy() {
    setBusy(true);
    setStatus("");
    try {
      await navigator.clipboard.writeText(value);
      setStatus("已复制");
    } catch {
      setStatus("复制失败，请选中文字手动复制。");
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="agent-copy-control">
      <button type="button" className="agent-copy-button" aria-label={label} disabled={busy} onClick={copy}>
        复制
      </button>
      <span role="status" className="agent-copy-status">
        {status}
      </span>
    </span>
  );
}

function inline(text) {
  const tokens =
    /`([^`\n]{1,4096})`|\*\*([^*\n]{1,4096})\*\*|(?<!!)\[([^\]\n]{1,512})\]\(([^)\s]{1,2048})\)/g;
  const parts = [];
  let cursor = 0;
  for (const match of text.matchAll(tokens)) {
    parts.push(text.slice(cursor, match.index));
    let token = match[0];
    if (match[1]) token = <code>{match[1]}</code>;
    else if (match[2]) token = <strong>{match[2]}</strong>;
    else if (/^https?:\/\//i.test(match[4])) {
      try {
        const url = new URL(match[4]);
        token = (
          <a href={url.href} target="_blank" rel="noopener noreferrer">
            {match[3]}
          </a>
        );
      } catch {
        /* Keep malformed addresses as literal text. */
      }
    }
    parts.push(<Fragment key={match.index}>{token}</Fragment>);
    cursor = match.index + match[0].length;
  }
  return [...parts, text.slice(cursor)];
}

const cells = (line) =>
  line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
function isTable(lines, i) {
  if (!lines[i]?.includes("|") || !lines[i + 1]?.includes("|")) return false;
  const headers = cells(lines[i]),
    separators = cells(lines[i + 1]);
  return (
    headers.length > 1 &&
    headers.length === separators.length &&
    separators.every((cell) => /^:?-{3,}:?$/.test(cell))
  );
}
function startsBlock(lines, i) {
  const line = lines[i];
  return (
    !line.trim() || [fence, heading, list, quote].some((pattern) => pattern.test(line)) || isTable(lines, i)
  );
}

function markdown(content) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks = [];
  for (let i = 0; i < lines.length;) {
    const start = i,
      line = lines[i++];
    if (!line.trim()) continue;
    const code = line.match(fence),
      title = line.match(heading),
      item = line.match(list);
    if (code) {
      const end = new RegExp(`^ {0,3}${code[1][0]}{${code[1].length},}\\s*$`);
      const from = i;
      while (i < lines.length && !end.test(lines[i])) i++;
      const value = lines.slice(from, i++).join("\n");
      blocks.push(
        <div className="agent-code-block" key={start}>
          <div className="agent-code-head">
            <span className="agent-code-language">
              {code[2].trim().split(/\s/)[0].slice(0, 32) || "代码"}
            </span>
            <CopyControl value={value} label="复制代码" />
          </div>
          <pre>
            <code>{value}</code>
          </pre>
        </div>,
      );
    } else if (title) {
      const Tag = `h${Math.min(title[1].length + 2, 6)}`;
      blocks.push(<Tag key={start}>{inline(title[2])}</Tag>);
    } else if (isTable(lines, start)) {
      const headers = cells(line),
        rows = [];
      i++;
      while (i < lines.length && lines[i].includes("|") && cells(lines[i]).length === headers.length)
        rows.push(cells(lines[i++]));
      blocks.push(
        <div className="agent-table-wrap" key={start}>
          <table>
            <thead>
              <tr>
                {headers.map((h, n) => (
                  <th key={n} scope="col">
                    {inline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, n) => (
                <tr key={n}>
                  {row.map((cell, j) => (
                    <td key={j}>{inline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (item) {
      const Tag = item[2] ? "ol" : "ul",
        items = [item[3]];
      while (i < lines.length) {
        const next = lines[i].match(list);
        if (!next || Boolean(item[2]) !== Boolean(next[2])) break;
        items.push(next[3]);
        i++;
      }
      blocks.push(
        <Tag key={start} start={item[2] ? Number(item[2]) : undefined}>
          {items.map((v, n) => (
            <li key={n}>{inline(v)}</li>
          ))}
        </Tag>,
      );
    } else if (quote.test(line)) {
      while (i < lines.length && quote.test(lines[i])) i++;
      blocks.push(
        <blockquote key={start}>
          {inline(
            lines
              .slice(start, i)
              .map((v) => v.replace(quote, "$1"))
              .join("\n"),
          )}
        </blockquote>,
      );
    } else {
      while (i < lines.length && !startsBlock(lines, i)) i++;
      blocks.push(<p key={start}>{inline(lines.slice(start, i).join("\n"))}</p>);
    }
  }
  return blocks;
}

function Timestamp({ value }) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
  )
    return null;
  const date = new Date(value),
    [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > new Date(Date.UTC(year, month, 0)).getUTCDate() ||
    Number.isNaN(date.getTime())
  )
    return null;
  return (
    <time dateTime={date.toISOString()} title={date.toLocaleString()}>
      {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}
export default function AgentMessage({ message }) {
  const role = Object.hasOwn(roles, message.role) ? message.role : "system";
  const content = typeof message.content === "string" ? message.content : "";
  return (
    <article className="agent-message" data-role={role}>
      <div className="agent-message-head">
        <strong>{roles[role]}</strong>
        <Timestamp value={message.created_at} />
        <CopyControl label="复制消息" value={content} />
      </div>
      <div className="agent-message-body">
        {role === "assistant" ? markdown(content) : <p className="agent-message-plain">{content}</p>}
      </div>
    </article>
  );
}
