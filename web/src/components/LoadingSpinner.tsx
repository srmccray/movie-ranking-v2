type Props = {
  label: string;
  size?: "sm" | "md" | "lg";
  inline?: boolean;
};

export function LoadingSpinner({ label, size = "md", inline = false }: Props) {
  return (
    <span
      className={inline ? "loading-inline" : "loading-state-card"}
      role="status"
      aria-live="polite"
    >
      <span className={`spinner spinner-${size}`} aria-hidden="true" />
      <span className={inline ? undefined : "muted"}>{label}</span>
    </span>
  );
}
