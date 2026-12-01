import {
  columnFilteringFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { number } from "./ResearchTable.jsx";

const features = tableFeatures({
  columnFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});
const columns = [
  {
    id: "residue",
    header: "参考残基",
    accessorFn: (row) => `${row.chain}:${row.resid}${row.icode || ""}`,
    sortFn: sortFn_alphanumeric,
    filterFn: (row, id, query) => {
      const text = `${row.getValue(id)} ${row.getValue("names")}`.toLowerCase();
      return text.includes(query.trim().toLowerCase());
    },
  },
  {
    id: "names",
    header: "参考 → 对照",
    accessorFn: (row) => `${row.reference_names.join("/")} → ${row.comparison_names.join("/")}`,
    sortFn: sortFn_text,
  },
  {
    id: "rmsf_nm",
    header: "ΔRMSF (nm)",
    accessorFn: (row) => row.rmsf_nm?.difference ?? undefined,
    sortFn: (a, b, id) => Math.abs(a.getValue(id)) - Math.abs(b.getValue(id)),
    cell: ({ getValue }) => number(getValue()),
  },
  {
    id: "displacement_nm",
    header: "Δ前后位移 (nm)",
    accessorFn: (row) => row.displacement_nm?.difference ?? undefined,
    sortFn: sortFn_basic,
    cell: ({ getValue }) => number(getValue()),
  },
  {
    id: "contact_occupancy",
    header: "Δ接触占有率 (百分点)",
    accessorFn: (row) => row.contact_occupancy?.difference == null ? undefined : row.contact_occupancy.difference * 100,
    sortFn: sortFn_basic,
    cell: ({ getValue }) => number(getValue(), 1),
  },
];

export default function ResidueComparisonTable({ residues }) {
  const table = useTable({
    features, columns, data: residues,
    initialState: { sorting: [{ id: "rmsf_nm", desc: true }], pagination: { pageIndex: 0, pageSize: 50 } },
    defaultColumn: { sortUndefined: "last" },
    enableMultiSort: false,
    enableSortingRemoval: false,
  });
  const filter = table.getColumn("residue");
  const rows = table.getRowModel().rows;
  const count = table.getRowCount();
  return (
    <>
      <div className="research-table-tools">
        <label>
          筛选残基差异
          <input type="search" placeholder="链:编号 / 参考或对照名称" value={filter.getFilterValue() ?? ""}
            onChange={(event) => filter.setFilterValue(event.target.value)} />
        </label>
      </div>
      <p id="residue-sort-note" className="research-method">ΔRMSF 按绝对值排序，位移和占有率按带符号的差值排序。缺失值排在最后。</p>
      <div className="research-table-scroll">
        <table aria-labelledby="residue-comparison-title" aria-describedby="residue-sort-note">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map(({ id, column }) => {
                  const order = column.getIsSorted();
                  return (
                    <th key={id} scope="col" aria-sort={order ? (order === "asc" ? "ascending" : "descending") : undefined}>
                      <button type="button" className="residue-sort" onClick={column.getToggleSortingHandler()}>
                        {column.columnDef.header} <span aria-hidden="true">{order === "asc" ? "↑" : order === "desc" ? "↓" : "↕"}</span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {row.getAllCells().map((cell) => <td key={cell.id}><table.FlexRender cell={cell} /></td>)}
              </tr>
            ))}
            {!count && <tr><td colSpan={columns.length}>没有匹配的残基</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="research-pager">
        <button type="button" className="tool-button" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>上一页</button>
        <span role="status">
          {count > 0 && `第 ${table.state.pagination.pageIndex + 1} / ${table.getPageCount()} 页 · `}
          {count} / {residues.length} 个残基
        </span>
        <button type="button" className="tool-button" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>下一页</button>
      </div>
    </>
  );
}
