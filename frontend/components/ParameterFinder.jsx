import WorkbenchHeading from "./WorkbenchHeading.jsx";
import { useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { focusComposeField } from "../controllers/submission-validation.js";

const stages = { inputs: "体系输入", parameters: "模拟设置", resources: "检查运行" };
const normalize = (text) => text.trim().toLowerCase().replaceAll("-", "_");

// Read the current form when the finder opens, including per-ligand controls.
// Closed disclosures and inactive steps are navigable, inapplicable workflows are not.
function listFields() {
  const entries = [];
  const fields = document.querySelectorAll("#job-form [data-compose-panel] :is(input,select,textarea)");
  for (const field of fields) {
    const label = field.closest("label");
    const name = field.name || field.dataset.ligandField;
    if (!label || !name || field.matches(":disabled, [type=radio], [type=file], [type=hidden]")) continue;
    if (field.closest('[hidden]:not(#mdp-panel-body), [data-mode="prepared"] .ligand-acpype-only, [data-mode="acpype"] .ligand-prepared-only')) continue;
    const ligand = field.closest("[data-ligand-index]");
    const stage = stages[field.closest("[data-compose-panel]").dataset.composePanel];
    const labelText = [...label.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    const title = label.dataset.fieldTitle || labelText?.textContent.trim() || name;
    const alias = label.querySelector("small")?.textContent.trim() || "";
    const group = ligand ? `${stage} · 配体 ${Number(ligand.dataset.ligandIndex) + 1}` : stage;
    entries.push({ field, name, title, alias, group, keywords: normalize([name, title, alias, group, label.title].join(" ")) });
  }
  return entries;
}

export default function ParameterFinder() {
  const dialog = useRef(null);
  const search = useRef(null);
  const [fields, setFields] = useState([]);
  const [query, setQuery] = useState("");
  const term = normalize(query);
  const words = term.split(/\s+/);
  const matches = fields.filter(item => words.every(word => item.keywords.includes(word)));
  const rank = item => [item.name, item.alias, item.title].some(text => normalize(text) === term) ? 0 : 1;
  if (term) matches.sort((a, b) => rank(a) - rank(b));

  function open() {
    setFields(listFields());
    setQuery("");
    dialog.current.showModal();
    search.current.focus();
  }
  function choose(item) {
    dialog.current.close();
    focusComposeField(item.field);
  }
  return (
    <>
      <Button label="查找参数" variant="secondary" icon={<span className="shell-icon" data-ui-icon="search" />} aria-haspopup="dialog" onClick={open} />
      <dialog ref={dialog} className="product-dialog parameter-finder" onClose={() => setFields([])} aria-labelledby="parameter-finder-title">
        <form method="dialog" className="product-dialog-head">
          <WorkbenchHeading icon="search" id="parameter-finder-title">查找参数</WorkbenchHeading>
          <button type="submit" aria-label="关闭参数查找">关闭</button>
        </form>
        <input ref={search} type="search" aria-label="搜索当前工作流参数" placeholder="输入中文名或参数名，如温度、tau_t、ntomp" autoComplete="off" spellCheck={false}
          value={query} onChange={event => setQuery(event.target.value)}
          onKeyDown={event => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
            event.preventDefault();
            if (term && matches.length) choose(matches[0]);
          }} />
        <p className="finder-status" role="status">{matches.length ? `当前工作流 · ${matches.length} 个参数` : "当前工作流没有匹配的参数，请换个关键词。"}</p>
        <ul aria-label="匹配参数" className="finder-results" key={query}>
          {matches.map(item => (
            <li key={`${item.group}:${item.name}`}>
              <button type="button" onClick={() => choose(item)}>
                <span><strong>{item.title}</strong><code>{item.name}</code></span><small>{item.group}</small>
              </button>
            </li>
          ))}
        </ul>
        <p className="finder-hint">回车定位首项。需要专业视图的参数会自动切换视图。</p>
      </dialog>
    </>
  );
}
