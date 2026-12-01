import { Heading } from "@astryxdesign/core/Heading";

// Keep controller-owned title text on the heading itself. The icon is a sibling
// so changing a job name or dialog title cannot remove it.
export default function WorkbenchHeading({ icon, children, level = 2, ...props }) {
  return (
    <div className="workbench-heading">
      <span className="heading-icon" data-ui-icon={icon} aria-hidden="true" />
      <Heading level={level} {...props}>{children}</Heading>
    </div>
  );
}
