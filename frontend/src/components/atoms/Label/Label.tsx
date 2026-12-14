import type { LabelHTMLAttributes, ReactNode } from "react";
import styles from "./Label.module.css";

export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  children: ReactNode;
  required?: boolean;
}

export function Label({ required = false, children, className, ...rest }: LabelProps) {
  const classes = [styles.label, className].filter((entry): entry is string => typeof entry === "string").join(" ");
  return (
    <label className={classes} {...rest}>
      {children}
      {required ? (
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      ) : null}
    </label>
  );
}
