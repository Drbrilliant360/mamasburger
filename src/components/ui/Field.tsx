import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import styles from "./Field.module.css";

interface FieldExtras {
  label: ReactNode;
  error?: ReactNode;
  hint?: ReactNode;
  optional?: boolean;
}

function useField(id: string | undefined, { error, hint, optional }: Omit<FieldExtras, "label">, describedBy?: string) {
  const auto = useId();
  const controlId = id ?? auto;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  return {
    hintId,
    errorId,
    control: {
      id: controlId,
      "aria-invalid": error ? true : undefined,
      "aria-required": optional ? undefined : true,
      "aria-describedby": cx(error && errorId, hint && hintId, describedBy) || undefined,
    },
  };
}

function Shell({
  field,
  label,
  error,
  hint,
  optional,
  className,
  children,
}: FieldExtras & { field: ReturnType<typeof useField>; className?: string; children: ReactNode }) {
  return (
    <div className={cx(styles.field, className)}>
      <label className={styles.label} htmlFor={field.control.id}>
        {label}
        {optional && <span className={styles.optional}> (optional)</span>}
      </label>
      {hint && (
        <p id={field.hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={field.errorId} className={styles.error}>
          <Icon name="alert" size={18} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

/** className goes on the wrapper; every other attribute and ref goes on the input. */
export function Field({ label, error, hint, optional, className, id, ...rest }: FieldExtras & ComponentProps<"input">) {
  const field = useField(id, { error, hint, optional }, rest["aria-describedby"]);
  return (
    <Shell {...{ field, label, error, hint, optional, className }}>
      <input type="text" {...rest} {...field.control} className={styles.control} />
    </Shell>
  );
}

export function TextAreaField({ label, error, hint, optional, className, id, ...rest }: FieldExtras & ComponentProps<"textarea">) {
  // Typing stops at the limit, so say when it is near.
  const left = rest.maxLength !== undefined && typeof rest.value === "string" ? rest.maxLength - rest.value.length : undefined;
  const field = useField(id, { error, hint, optional }, rest["aria-describedby"]);
  return (
    <Shell {...{ field, label, error, hint, optional, className }}>
      <textarea rows={3} {...rest} {...field.control} className={cx(styles.control, styles.area)} />
      {left !== undefined && left <= 40 && (
        <p className={styles.left}>{left === 0 ? "No more room. Shorten this to add more." : `${left} characters left`}</p>
      )}
    </Shell>
  );
}
