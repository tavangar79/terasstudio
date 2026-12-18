// All reservations with filters (night, step, search). Filters live in the URL, e.g. ?status=APPROVED
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, FileDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import EmptyState from '@/components/EmptyState';
import PrintReservations from '@/components/PrintReservations';
import { api } from '@/api';
import { STATUS, faDate, faNum, toman } from '@/utils';

const PAGE_SIZE = 25;
const ALL = 'all'; // Select can't have an empty value, so "all" means "no filter"

export default function Reservations() {
  const [params, setParams] = useSearchParams();
  const [nights, setNights] = useState([]);
  const [list, setList] = useState(null);
  const [search, setSearch] = useState(params.get('q') || '');
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const night = params.get('night') || ALL;
  const status = params.get('status') || ALL;
  const q = params.get('q') || '';

  useEffect(() => {
    api.get('/api/nights').then(setNights);
  }, []);

  useEffect(() => {
    setList(null);
    setPage(1);
    const query = new URLSearchParams({ night: night === ALL ? '' : night, status: status === ALL ? '' : status, q });
    api.get(`/api/reservations?${query}`).then(setList);
  }, [night, status, q]);

  function setFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value && value !== ALL) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  const pages = list ? Math.max(1, Math.ceil(list.length / PAGE_SIZE)) : 1;
  const rows = list ? list.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) : [];

  // Text of the active filters, printed at the top of the PDF
  const filterText =
    [
      night !== ALL && nights.find((n) => n._id === night)?.title,
      status !== ALL && STATUS[status]?.label,
      q && `جستجو: ${q}`,
    ]
      .filter(Boolean)
      .join(' · ') || 'همه رزروها';

  return (
    <>
      <PageHeader
        title="رزروها"
        description={list ? `${faNum(list.length)} رزرو` : 'در حال بارگذاری…'}
        actions={
          // Opens the print dialog; choose "Save as PDF". Exports ALL filtered rows, not just this page.
          <Button variant="outline" onClick={() => window.print()} disabled={!list?.length}>
            <FileDown />
            خروجی PDF
          </Button>
        }
      />
      {list && <PrintReservations list={list} filters={filterText} />}

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Select value={night} onValueChange={(v) => setFilter('night', v)}>
          <SelectTrigger className="w-full sm:w-48" aria-label="فیلتر شب">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>همه شب‌ها</SelectItem>
            {nights.map((n) => (
              <SelectItem key={n._id} value={n._id}>
                {n.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={(v) => setFilter('status', v)}>
          <SelectTrigger className="w-full sm:w-48" aria-label="فیلتر مرحله">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>همه مراحل</SelectItem>
            {Object.entries(STATUS).map(([k, s]) => (
              <SelectItem key={k} value={k}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <form
          className="relative w-full sm:w-72"
          onSubmit={(e) => {
            e.preventDefault();
            setFilter('q', search.trim());
          }}
          role="search"
        >
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو: نام، آیدی، کد رزرو، توضیحات + Enter"
            aria-label="جستجو"
            className="ps-9"
          />
        </form>
      </div>

      {list && list.length === 0 ? (
        <EmptyState title="رزروی پیدا نشد" description="فیلترها را تغییر دهید." />
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead>کد</TableHead>
                <TableHead>نام</TableHead>
                <TableHead>اینستاگرام</TableHead>
                <TableHead>شب</TableHead>
                <TableHead className="text-center">نفرات</TableHead>
                <TableHead>مبلغ (تومان)</TableHead>
                <TableHead>مرحله</TableHead>
                <TableHead className="text-center">ورود</TableHead>
                <TableHead>آخرین تغییر</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!list
                ? Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={9}>
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : rows.map((r) => (
                    <TableRow
                      key={r._id}
                      tabIndex={0}
                      onClick={() => navigate(`/reservations/${r._id}`)}
                      onKeyDown={(e) => e.key === 'Enter' && navigate(`/reservations/${r._id}`)}
                      className="h-12 cursor-pointer focus-visible:bg-muted focus-visible:outline-none"
                    >
                      <TableCell className="font-mono text-xs">{r.code}</TableCell>
                      <TableCell className="font-medium">
                        {r.name || '—'}
                        {r.description && <p className="max-w-48 truncate text-xs font-normal text-muted-foreground">{r.description}</p>}
                      </TableCell>
                      <TableCell dir="ltr" className="text-right text-muted-foreground">
                        {r.username ? `@${r.username}` : r.igUserId}
                      </TableCell>
                      <TableCell>{r.night?.title}</TableCell>
                      <TableCell className="tabular text-center">{faNum(r.peopleCount)}</TableCell>
                      <TableCell className="tabular">{toman(r.totalPrice)}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="tabular text-center">{r.status === 'APPROVED' ? `${faNum(r.arrivedCount)}/${faNum(r.peopleCount)}` : '—'}</TableCell>
                      <TableCell className="text-muted-foreground">{faDate(r.updatedAt)}</TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pages */}
      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-2" aria-label="صفحه‌ها">
          <Button variant="outline" size="icon" onClick={() => setPage(page - 1)} disabled={page === 1} aria-label="صفحه قبل">
            <ChevronRight />
          </Button>
          <span className="tabular min-w-20 text-center text-sm">
            صفحه {faNum(page)} از {faNum(pages)}
          </span>
          <Button variant="outline" size="icon" onClick={() => setPage(page + 1)} disabled={page === pages} aria-label="صفحه بعد">
            <ChevronLeft />
          </Button>
        </nav>
      )}
    </>
  );
}
