import { Fragment } from "react";
import { logView } from "../result-state.js";

function severity(text, enabled) {
  if (!enabled) return text;
  const parts = [],
    pattern = /\b(error|fatal|failed|failure|exception|warning|warn|step(?:\s+\d+)?|stage(?:\s+\d+)?)\b/gi;
  let cursor = 0;
  for (const hit of text.matchAll(pattern)) {
    const token = hit[0];
    const className = /^warn/i.test(token) ? "log-warning" : /^st/i.test(token) ? "log-step" : "log-error";
    parts.push(
      text.slice(cursor, hit.index),
      <span key={hit.index} className={className}>
        {token}
      </span>,
    );
    cursor = hit.index + token.length;
  }
  return [...parts, text.slice(cursor)];
}
export default function LogText() {
  const { text, marks = [], current, length, highlighted } = logView.useValue();
  if (!marks.length) return severity(text, highlighted);
  let cursor = 0;
  const parts = marks.map((offset) => {
    const before = text.slice(cursor, offset);
    cursor = offset + length;
    return (
      <Fragment key={offset}>
        {severity(before, highlighted)}
        <mark className={offset === current ? "log-current" : undefined}>{text.slice(offset, cursor)}</mark>
      </Fragment>
    );
  });
  return (
    <>
      {parts}
      {severity(text.slice(cursor), highlighted)}
    </>
  );
}
