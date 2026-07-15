import { TableCell, TableRow } from "@/components/ui/table";

export function TableLoadingRow({ colSpan }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="text-center text-muted-foreground">
        Loading...
      </TableCell>
    </TableRow>
  );
}

export function TableEmptyRow({ colSpan, message }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="text-center text-muted-foreground">
        {message}
      </TableCell>
    </TableRow>
  );
}
