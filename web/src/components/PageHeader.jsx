// Title of a page + optional description and buttons on the other side.
// <PageHeader title="رزروها" description="۸۸ رزرو" actions={<Button>...</Button>} />
export default function PageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl leading-relaxed font-bold text-balance">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
