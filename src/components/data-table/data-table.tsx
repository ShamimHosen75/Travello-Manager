import { useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type DataColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  className?: string;
  /** The column shown as the card title on phones. */
  primary?: boolean;
  /** Left out of the phone card view. */
  hideOnMobile?: boolean;
};

export type DataFilter<T> = {
  id: string;
  label: string;
  options: { value: string; label: string }[];
  getValue: (row: T) => string;
};

const ALL = "__all";

/**
 * Shared list view: search, select filters, pagination, a table on wide
 * screens and stacked cards on phones.
 */
export function DataTable<T>({
  rows,
  columns,
  getRowId,
  searchText,
  searchPlaceholder = "Search",
  filters = [],
  pageSize = 20,
  isLoading,
  error,
  emptyText = "Nothing to show yet.",
  toolbar,
  onRowClick,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  getRowId: (row: T) => string;
  searchText?: (row: T) => string;
  searchPlaceholder?: string;
  filters?: DataFilter<T>[];
  pageSize?: number;
  isLoading?: boolean | undefined;
  /** A failed load, shown instead of an empty list. */
  error?: Error | null | undefined;
  emptyText?: string;
  toolbar?: ReactNode;
  onRowClick?: (row: T) => void;
}) {
  const [query, setQuery] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && searchText && !searchText(row).toLowerCase().includes(q)) return false;
      return filters.every((f) => {
        const v = filterValues[f.id];
        return !v || v === ALL || f.getValue(row) === v;
      });
    });
  }, [rows, query, searchText, filters, filterValues]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = filtered.slice(current * pageSize, current * pageSize + pageSize);
  const primary = columns.find((c) => c.primary) ?? columns[0]!;

  return (
    <div className="space-y-3">
      {(searchText || filters.length > 0 || toolbar) && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {searchText && (
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
                placeholder={searchPlaceholder}
                className="pl-8"
                aria-label={searchPlaceholder}
              />
            </div>
          )}
          {filters.map((f) => (
            <Select
              key={f.id}
              value={filterValues[f.id] ?? ALL}
              onValueChange={(v) => {
                setFilterValues((s) => ({ ...s, [f.id]: v }));
                setPage(0);
              }}
            >
              <SelectTrigger className="sm:w-44" aria-label={f.label}>
                <SelectValue placeholder={f.label} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All {f.label.toLowerCase()}</SelectItem>
                {f.options.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
          {toolbar && <div className="flex flex-wrap gap-2 sm:ml-auto">{toolbar}</div>}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-center text-sm text-destructive">
          Could not load this list: {error.message}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          {rows.length === 0 ? emptyText : "No rows match your search or filters."}
        </div>
      ) : (
        <>
          <div className="responsive-table hidden overflow-x-auto rounded-lg border md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  {columns.map((c) => (
                    <TableHead
                      key={c.id}
                      className={cn("whitespace-nowrap", c.align === "right" && "text-right")}
                    >
                      {c.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((row) => (
                  <TableRow
                    key={getRowId(row)}
                    className={cn(onRowClick && "cursor-pointer")}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                  >
                    {columns.map((c) => (
                      <TableCell
                        key={c.id}
                        className={cn(
                          c.align === "right" && "text-right tabular-nums",
                          c.className,
                        )}
                      >
                        {c.cell(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-2 md:hidden">
            {visible.map((row) => (
              <li
                key={getRowId(row)}
                className={cn(
                  "rounded-lg border bg-card p-3 shadow-sm",
                  onRowClick && "cursor-pointer active:bg-accent",
                )}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                <div className="font-medium">{primary.cell(row)}</div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                  {columns
                    .filter((c) => c !== primary && !c.hideOnMobile)
                    .map((c) => (
                      <div key={c.id} className="min-w-0">
                        <dt className="text-xs text-muted-foreground">{c.header}</dt>
                        <dd className="truncate">{c.cell(row)}</dd>
                      </div>
                    ))}
                </dl>
              </li>
            ))}
          </ul>

          <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>
              {filtered.length} {filtered.length === 1 ? "row" : "rows"}
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  disabled={current === 0}
                  onClick={() => setPage(current - 1)}
                  aria-label="Previous page"
                >
                  <ChevronLeft />
                </Button>
                <span className="tabular-nums">
                  {current + 1} / {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-8"
                  disabled={current >= pageCount - 1}
                  onClick={() => setPage(current + 1)}
                  aria-label="Next page"
                >
                  <ChevronRight />
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
