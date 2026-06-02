export interface FieldErrorProps {
  message?: string;
  id?: string;
}
/** Inline field error. Renders nothing when message is empty, so call sites
 *  can stop casting `errors.x?.message as string` and stop hand-rolling the
 *  conditional + role="alert" markup. */
export function FieldError({ message, id }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs text-red-600" role="alert">
      {message}
    </p>
  );
}
