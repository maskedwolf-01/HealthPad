"use client";

import React from "react";
import { DownloadSimple, ChartBar } from "@phosphor-icons/react";

const INDICATORS = [
  { code: "ANC_1ST", label: "Antenatal Care — 1st Visit", count: 0, status: "Draft" },
  { code: "PENTA_3", label: "Immunisation — Penta 3", count: 0, status: "Draft" },
  { code: "OPD_TOT", label: "Outpatient Attendance Total", count: 0, status: "Draft" },
  { code: "FP_NEW", label: "Family Planning New Acceptors", count: 0, status: "Draft" },
];

export default function ProviderReportsPage() {
  function handleExportCsv() {
    const header = "code,indicator,count,status\n";
    const rows = INDICATORS.map(
      (r) => `${r.code},"${r.label}",${r.count},${r.status}`
    ).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "healthpad-dhis2-draft.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
            DHIS2 Reports
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">
            Monthly facility reconciliation ledger with CSV export.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#006EFF] text-white text-xs font-semibold hover:bg-[#0058CC] self-start sm:self-auto"
        >
          <DownloadSimple className="w-4 h-4" />
          <span>Export CSV</span>
        </button>
      </div>

      <div className="rounded-xl bg-white border border-[#E2E8F0] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex items-center gap-2">
          <ChartBar className="w-4 h-4 text-[#006EFF]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Monthly Indicator Tallies
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFC] text-[11px] uppercase tracking-wider text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-5 py-3">Code</th>
                <th className="px-5 py-3">Indicator</th>
                <th className="px-5 py-3 text-right">Count</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {INDICATORS.map((row) => (
                <tr key={row.code} className="hover:bg-[#F8FAFC]">
                  <td className="px-5 py-3.5 font-mono text-xs text-[#006EFF]">
                    {row.code}
                  </td>
                  <td className="px-5 py-3.5 text-[#0A1628] font-medium">
                    {row.label}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums text-[#0A1628]">
                    {row.count}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#64748B]">
                    {row.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
