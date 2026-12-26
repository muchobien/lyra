type DateProps = { value?: string | null; timeStyle?: "short" };

export function DateTime({ value, timeStyle }: DateProps) {
  if (!value) {
    return <span>—</span>;
  }
  return (
    <time dateTime={value} title={new Date(value).toLocaleString()}>
      {new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle }).format(
        new Date(value),
      )}
    </time>
  );
}
