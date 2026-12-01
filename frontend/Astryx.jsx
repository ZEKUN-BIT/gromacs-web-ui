import { Badge } from "@astryxdesign/core/Badge";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import "./astryx.css";

export function Metadata({ fields, label, columns = "multi" }) {
  return (
    <div className="workbench-metadata" data-astryx-theme="neutral">
      <MetadataList columns={columns} role="group" aria-label={label}>
        {fields.map((field) => (
          <MetadataListItem key={field.id || field.label} label={field.label}>
            <strong id={field.id}>{field.value}</strong>
          </MetadataListItem>
        ))}
      </MetadataList>
    </div>
  );
}

export function StatusBadge({ label, variant }) {
  return (
    <span data-astryx-theme="neutral">
      <Badge label={label} variant={variant} />
    </span>
  );
}
