import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** La clase global comparte los estilos de error con los selects. */
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid = false, className, ...rest },
  ref,
) {
  const classes = ["input-base", className].filter((entry): entry is string => typeof entry === "string").join(" ");
  return <input ref={ref} className={classes} aria-invalid={invalid ? true : undefined} {...rest} />;
});
