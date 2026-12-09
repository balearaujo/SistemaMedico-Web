import { useId } from "react";
import type { FormEvent } from "react";
import { IconWrapper } from "../../atoms/IconWrapper";
import { IconPaths } from "../../atoms/IconWrapper/icons";
import { Input } from "../../atoms/Input";
import { Label } from "../../atoms/Label";
import { Spinner } from "../../atoms/Spinner";
import styles from "./SearchBar.module.css";

export interface SearchBarProps {
  value: string;
  onValueChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  loading?: boolean;
  /** Nombre accesible del campo de búsqueda. */
  label?: string;
}

export function SearchBar({
  value,
  onValueChange,
  onSubmit,
  placeholder = "Buscar…",
  loading = false,
  label = "Buscar",
}: SearchBarProps) {
  const inputId = useId();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <form role="search" className={styles.search} onSubmit={handleSubmit}>
      <Label htmlFor={inputId} className="visually-hidden">
        {label}
      </Label>
      <IconWrapper size={18} className={styles.searchIcon}>
        {IconPaths.search}
      </IconWrapper>
      <Input
        id={inputId}
        type="search"
        className={styles.searchInput}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(event) => onValueChange(event.target.value)}
      />
      {loading ? (
        <span className={styles.loadingIndicator}>
          <Spinner size="sm" />
        </span>
      ) : value !== "" ? (
        <button
          type="button"
          className={styles.clearButton}
          aria-label="Limpiar búsqueda"
          onClick={() => onValueChange("")}
        >
          <IconWrapper size={14}>{IconPaths.x}</IconWrapper>
        </button>
      ) : null}
    </form>
  );
}
