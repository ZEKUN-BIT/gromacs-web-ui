import { choiceList } from "../option-state.js";
export default function Options({ name, children }) {
  const rows = choiceList(name).useValue();
  return rows
    ? rows.map(([value, label = value, disabled]) => (
        <option key={value} value={value} disabled={disabled}>
          {label}
        </option>
      ))
    : children;
}
