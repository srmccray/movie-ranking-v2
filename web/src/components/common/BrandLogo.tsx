type Props = {
  size?: "sm" | "md" | "lg";
  alt?: string;
};

export function BrandLogo({ size = "sm", alt = "" }: Props) {
  return (
    <img
      src="/logo-mark.png"
      alt={alt}
      aria-hidden={alt === ""}
      className={`brand-logo-img brand-logo-${size}`}
      decoding="async"
    />
  );
}