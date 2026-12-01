export const labels = {
  ca_rmsd_nm: "C-alpha RMSD (nm)",
  ca_rg_nm: "C-alpha Rg (nm)",
  ligand_rmsd_nm: "配体 RMSD / 蛋白拟合 (nm)",
  ligand_self_rmsd_nm: "配体 RMSD / 自身拟合 (nm)",
  contact_residues: "接触残基数",
  pocket_retention: "初始口袋保持率 (%)",
};

export const number = (value, digits = 3) => (value == null ? "不可计算" : Number(value).toFixed(digits));
export const valueLabel = (key, value) =>
  number(value == null ? null : value * (key === "pocket_retention" ? 100 : 1));
export const fileLink = (job, path) =>
  `/api/jobs/${encodeURIComponent(job)}/download?path=${encodeURIComponent(path)}`;

export function Notes({ items = [] }) {
  return (
    <ul className="research-notes">
      {items.map((text, index) => (
        <li key={index}>{text}</li>
      ))}
    </ul>
  );
}

export function ResearchTable({ headers, rows }) {
  return (
    <div className="research-table-scroll">
      <table>
        <thead>
          <tr>
            {headers.map((header, index) => (
              <th key={index} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
