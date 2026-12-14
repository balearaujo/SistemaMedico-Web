import type { ReactNode } from "react";
import styles from "./IconWrapper.module.css";

export interface IconWrapperProps {
  size?: number;
  children: ReactNode;
  label?: string;
  className?: string;
}

export function IconWrapper({ size = 20, children, label, className }: IconWrapperProps) {
  const classes = ["icon-wrapper", styles.icon, className].filter((entry) => typeof entry === "string").join(" ");

  if (label !== undefined) {
    return (
      <svg
        className={classes}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        role="img"
        aria-label={label}
      >
        {children}
      </svg>
    );
  }

  return (
    <svg
      className={classes}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}
