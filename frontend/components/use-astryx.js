import { useEffect, useState } from "react";

let load;
export function useAstryx(active) {
  const [components, setComponents] = useState(null);
  useEffect(() => {
    if (!active) return;
    let mounted = true;
    load ??= import("../Astryx.jsx").catch((error) => {
      console.warn("组件样式未加载，继续使用基础视图。", error);
      return null;
    });
    load.then((module) => {
      if (mounted) setComponents(module);
    });
    return () => {
      mounted = false;
    };
  }, [active]);
  return components;
}
