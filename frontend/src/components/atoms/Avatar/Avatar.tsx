import styles from "./Avatar.module.css";

export type AvatarSize = "sm" | "md" | "lg";

export interface AvatarProps {
  name: string;
  size?: AvatarSize;
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter((part) => part.length > 0);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const first = parts[0].charAt(0);
  const last = parts[parts.length - 1].charAt(0);
  return `${first}${last}`.toUpperCase();
}

function hueFrom(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 360;
  }
  return hash;
}

// Es decorativo porque siempre aparece junto al nombre en texto.
export function Avatar({ name, size = "md" }: AvatarProps) {
  const hue = hueFrom(name);
  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={{ backgroundColor: `hsl(${hue} 45% 88%)`, color: `hsl(${hue} 45% 28%)` }}
      aria-hidden="true"
      title={name}
    >
      {initialsFrom(name)}
    </span>
  );
}
