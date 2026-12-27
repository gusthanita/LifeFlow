import Icon, { type IconName } from "./Icon";

// The heading at the top of every page, so they all share one font and size.
export default function PageTitle({ icon, title, children }: { icon: IconName; title: string; children?: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div style={{ width: 44, height: 44, borderRadius: 14, background: "var(--primary)", color: "var(--on-primary)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon name={icon} size={24} />
      </div>
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--foreground)", lineHeight: 1.2 }}>{title}</h1>
        {children && <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 2 }}>{children}</div>}
      </div>
    </div>
  );
}
