import s from "./ui.module.css";

export function Skeleton({ width, height, radius, className }: { width?: number | string; height: number | string; radius?: number; className?: string }) {
  return <div aria-hidden="true" className={[s.skeleton, className ?? ""].join(" ")} style={{ width: width ?? "100%", height, borderRadius: radius }} />;
}
