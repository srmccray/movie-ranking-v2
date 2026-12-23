type Props = {
  label: string;
  size?: "sm" | "md" | "lg";
  inline?: boolean;
  hideLabel?: boolean;
};

export function LoadingSpinner({ label, size = "md", inline = false, hideLabel = false }: Props) {
  return (
    <span
      className={inline ? "loading-inline" : "loading-state-card"}
      role="status"
      aria-live="polite"
    >
      <span className={`spinner spinner-${size}`} aria-hidden="true" />
      <span className={hideLabel ? "sr-only" : inline ? undefined : "muted"}>{label}</span>
    </span>
  );
}
