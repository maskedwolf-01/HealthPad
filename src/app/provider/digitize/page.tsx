"use client";

import React, { useState } from "react";
import { Scan, CheckCircle, FileText } from "@phosphor-icons/react";

export default function ProviderDigitizePage() {
  const [registerType, setRegisterType] = useState("ANC");
  const [fileName, setFileName] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#0A1628]">
          AI Register Digitization
        </h2>
        <p className="text-sm text-[#64748B] mt-0.5">
          Upload a paper register sheet for Gemini extraction and human-in-the-loop verification.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-4">
        <section className="lg:col-span-6 rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              Source Register
            </span>
            <select
              value={registerType}
              onChange={(e) => setRegisterType(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-[#CBD5E1] text-xs bg-white"
            >
              <option value="ANC">ANC Register</option>
              <option value="IMM">Immunisation Tally</option>
              <option value="OPD">Outpatient (OPD)</option>
              <option value="FP">Family Planning</option>
            </select>
          </div>

          <label className="flex flex-col items-center justify-center h-52 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#006EFF] cursor-pointer p-4 text-center transition-colors">
            <Scan className="w-7 h-7 text-[#006EFF] mb-2" />
            <p className="text-xs font-semibold text-[#0A1628]">
              {fileName ? fileName : "Drop scan or click to select register image"}
            </p>
            <p className="text-[11px] text-[#64748B] mt-1">
              PNG, JPG, or PDF · Non-diagnostic OCR staging
            </p>
            <input
              type="file"
              accept="image/*,application/pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setFileName(f.name);
                  setVerified(false);
                }
              }}
            />
          </label>
        </section>

        <section className="lg:col-span-6 rounded-xl bg-white border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#006EFF]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Human Verification Queue
              </span>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] divide-y divide-[#E2E8F0] text-xs">
              <div className="p-3 flex items-center justify-between">
                <span className="text-[#64748B]">Register Stream</span>
                <span className="font-mono font-semibold text-[#0A1628]">
                  {registerType}
                </span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-[#64748B]">Extracted Rows</span>
                <span className="font-mono tabular-nums text-[#0A1628]">
                  {fileName ? "Ready for OCR endpoint" : "0 rows"}
                </span>
              </div>
              <div className="p-3 flex items-center justify-between">
                <span className="text-[#64748B]">Verification Status</span>
                <span
                  className={`font-semibold ${
                    verified ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {verified ? "Approved by Staff" : "Pending Review"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!fileName || verified}
            onClick={() => setVerified(true)}
            className="w-full h-10 rounded-lg bg-[#0A1628] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{verified ? "Verified & Staged" : "Approve Extracted Tally"}</span>
          </button>
        </section>
      </div>
    </div>
  );
}
