import { Label } from '@/components/ui/label';

// A form field: label on top, the input, then a small hint or error under it.
// <Field id="name" label="نام" hint="..." error={errors.name}><Input id="name" /></Field>
export default function Field({ id, label, hint, error, children }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
