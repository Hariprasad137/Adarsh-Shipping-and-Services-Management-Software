"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Mail, Pencil, Phone } from "lucide-react";
import {
  OperationalPrimaryCell,
  OperationalStatus,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";
import { deleteAccountAction } from "@/modules/crm/actions";

type Customer = {
  id: string;
  name: string;
  companyName: string | null;
  email: string | null;
  phone: string | null;
  status: string | null;
  customerSubType: string | null;
  openingBalanceAmount: number | null;
  isPortalEnabled: boolean;
  updatedAt: Date;
};

export function CustomersTable({
  customers,
  hasActiveFilters,
  canManage,
}: {
  customers: Customer[];
  hasActiveFilters: boolean;
  canManage: boolean;
}) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const { totalPages, currentPage, paginated } = paginate(customers, page, rowsPerPage);
  const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });

  return (
    <>
      <OperationalTable>
        <thead>
          <tr>
            <OperationalTableHead>Customer Name</OperationalTableHead>
            <OperationalTableHead>Company Name</OperationalTableHead>
            <OperationalTableHead>Contact Info</OperationalTableHead>
            <OperationalTableHead>Outstanding Balance</OperationalTableHead>
            <OperationalTableHead>Last Updated</OperationalTableHead>
            <OperationalTableHead>Status</OperationalTableHead>
            <OperationalTableHead className="text-right">Actions</OperationalTableHead>
          </tr>
        </thead>
        <tbody>
          {customers.length === 0 ? (
            <OperationalTableEmpty colSpan={7}>
              <div className="flex flex-col items-center justify-center p-14 text-center">
                <p className="text-sm text-slate-800 dark:text-slate-100">
                  {hasActiveFilters ? "No customers match the current filters." : "No customers found in your master database."}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {hasActiveFilters ? "Try clearing filters or broadening the search." : "Create a new customer profile to start building the register."}
                </p>
              </div>
            </OperationalTableEmpty>
          ) : (
            paginated.map((customer) => {
              const balance = customer.openingBalanceAmount || 0;
              const statusTone = customer.status === "ACTIVE" ? "success" : "neutral";

              return (
                <tr key={customer.id}>
                  <OperationalPrimaryCell
                    primary={customer.name}
                    secondary={customer.customerSubType || "Business"}
                  />
                  <OperationalTableCell>{customer.companyName || customer.name}</OperationalTableCell>
                  <OperationalTableCell>
                    {customer.email || customer.phone ? (
                      <div className="space-y-1 text-sm text-slate-700 dark:text-slate-300">
                        {customer.email ? (
                          <div className="flex items-center gap-2">
                            <Mail className="size-4 text-slate-400" />
                            <span>{customer.email}</span>
                          </div>
                        ) : null}
                        {customer.phone ? (
                          <div className="flex items-center gap-2">
                            <Phone className="size-4 text-slate-400" />
                            <span>{customer.phone}</span>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-sm italic text-slate-400">No contact details</span>
                    )}
                  </OperationalTableCell>
                  <OperationalTableCell>
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                      {currencyFormatter.format(balance)}
                    </span>
                  </OperationalTableCell>
                  <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                    {customer.updatedAt.toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </OperationalTableCell>
                  <OperationalTableCell>
                    <OperationalStatus tone={statusTone}>
                      {customer.status || "ACTIVE"}
                    </OperationalStatus>
                  </OperationalTableCell>
                  <OperationalTableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link
                        href={`/crm/customers/${customer.id}`}
                        title="View details"
                        aria-label={`View ${customer.name}`}
                        className="inline-flex p-1.5 rounded-lg text-(--frappe-primary) hover:bg-(--frappe-primary-soft) transition-colors"
                      >
                        <Eye className="size-4" />
                      </Link>
                      {canManage ? (
                        <>
                          <Link
                            href={`/cha/customers/${customer.id}/edit`}
                            title="Edit customer"
                            aria-label={`Edit ${customer.name}`}
                            className="inline-flex p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="size-4" />
                          </Link>
                          <DeleteRecordButton
                            recordId={customer.id}
                            confirmMessage="Are you sure you want to delete this customer account? All linked contacts, jobs, and portal access may be affected."
                            deleteAction={deleteAccountAction}
                            className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                          />
                        </>
                      ) : null}
                    </div>
                  </OperationalTableCell>
                </tr>
              );
            })
          )}
        </tbody>
      </OperationalTable>
      <ListPagination
        page={currentPage}
        totalPages={totalPages}
        totalItems={customers.length}
        rowsPerPage={rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={(value) => {
          setRowsPerPage(value);
          setPage(1);
        }}
        itemLabel="customers"
      />
    </>
  );
}
