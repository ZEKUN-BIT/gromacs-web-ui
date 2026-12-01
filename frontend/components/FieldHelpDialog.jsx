import WorkbenchHeading from "./WorkbenchHeading.jsx";
export default function FieldHelpDialog() {
  return (
    <dialog id="field-help-dialog" className="product-dialog" aria-labelledby="field-help-title">
      <form method="dialog" className="product-dialog-head">
        <WorkbenchHeading icon="settings" id="field-help-title">参数说明</WorkbenchHeading>
        <button type="submit">关闭</button>
      </form>
      <p id="field-help-content" />
    </dialog>
  );
}
