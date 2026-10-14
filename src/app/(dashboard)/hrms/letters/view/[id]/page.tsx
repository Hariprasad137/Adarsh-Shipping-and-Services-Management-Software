"use client";

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import React, { useState, useEffect, use, useCallback } from "react";
import {
  CheckCircle,
  AlertTriangle,
  FileText,
  Download,
  ExternalLink,
  ShieldCheck,
  Signature,
  Loader2,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default function EmployeeLetterViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState<any>(null);
  const [signing, setSigning] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [nameSignature, setNameSignature] = useState("");
  const [checkTerms, setCheckTerms] = useState(false);

  const fetchDocument = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/hrms/letters/${id}`);
      const json = await res.json();
      if (json.ok) {
        setDoc(json.data);
        if (json.data.status === "ACCEPTED") {
          setAccepted(true);
        }
      } else {
        toast.error(json.error?.message || "Failed to load document");
      }
    } catch {
      toast.error("Network error loading document");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDocument();
  }, [fetchDocument]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkTerms) {
      toast.error("Please read and tick the terms acceptance box");
      return;
    }
    if (!nameSignature.trim()) {
      toast.error("Please type your full name to sign this document");
      return;
    }

    setSigning(true);
    try {
      const res = await fetch(`/api/hrms/letters/${id}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nameSignature }),
      });
      const json = await res.json();
      if (json.ok) {
        toast.success("Document accepted successfully!");
        setAccepted(true);
        fetchDocument();
      } else {
        toast.error(json.error?.message || "Acceptance failed");
      }
    } catch {
      toast.error("Failed to submit digital signature");
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500 dark:text-slate-400">
        <Loader2 className="size-8 animate-spin text-(--frappe-primary)" />
        <p className="text-xs font-semibold tracking-wider uppercase">
          Loading document review portal...
        </p>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="text-center py-20 text-slate-500 dark:text-slate-400 space-y-4">
        <AlertTriangle className="size-12 mx-auto text-amber-500" />
        <h2 className="text-lg font-bold uppercase">Document Not Found</h2>
        <p className="text-xs max-w-md mx-auto">
          The requested document could not be located, or you do not have
          permissions to review it.
        </p>
      </div>
    );
  }

  const auditTrail =
    typeof doc.auditTrail === "string"
      ? JSON.parse(doc.auditTrail || "[]")
      : doc.auditTrail || [];
  const isIssued = doc.status === "ISSUED";

  return (
    <div className="space-y-4">
      {/* Upper Info Banner */}
      <div className={`${cardClass} p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-2xl bg-(--frappe-primary-soft) flex items-center justify-center text-(--frappe-primary)">
              <FileText className="size-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-800 dark:text-slate-100 uppercase tracking-widest">
                Letters & Contracts Portal
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-0.5 uppercase tracking-wider">
                Document Review and Digital Signature Interface
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            {doc.pdfPath && (
              <a
                href={`/${doc.pdfPath}`}
                download
                className="inline-flex items-center justify-center gap-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white shadow-sm px-4 py-2 rounded-xl text-xs uppercase tracking-wide font-bold transition-colors"
              >
                <Download className="size-4" />
                <span>Download PDF</span>
              </a>
            )}
            {doc.docxPath && (
              <a
                href={`/${doc.docxPath}`}
                download
                className="inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 rounded-xl text-xs uppercase tracking-wide font-bold transition-colors"
              >
                <Download className="size-4" />
                <span>Download DOCX</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Document Details Panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className={cardClass}>
            <div className="border-b border-slate-200/90 dark:border-slate-800 p-4">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <ShieldCheck className="size-4 text-(--frappe-primary)" />
                Document Metadata & Integrity
              </h3>
            </div>
            <div className="p-4 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    Document Reference
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-100 font-mono">
                    {doc.letterNumber}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    Recipient Name
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {doc.user.name}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    Issue Date
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-100">
                    {doc.issuedAt
                      ? new Date(doc.issuedAt).toLocaleDateString("en-IN", {
                          dateStyle: "long",
                        })
                      : "Pending"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    Document Status
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                      doc.status === "ACCEPTED"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                        : doc.status === "ISSUED"
                          ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                          : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {doc.status}
                  </span>
                </div>
              </div>

              {doc.documentHash && (
                <div className="space-y-1 pt-2 border-t border-slate-200/90 dark:border-slate-800">
                  <span className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    SHA-256 PDF Hash
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 break-all select-all">
                    {doc.documentHash}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Browser PDF access */}
          <div className={`${cardClass} overflow-hidden`}>
            <div className="border-b border-slate-200/90 dark:border-slate-800 p-4">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <FileText className="size-4 text-(--frappe-primary)" />
                Letter Preview Access
              </h3>
            </div>
            <div className="p-6">
              {doc.pdfPath ? (
                <div className="space-y-4">
                  <p className="text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Open the issued letter in your browser&apos;s native PDF
                    viewer. The HRMS portal no longer embeds the preview inside
                    this page.
                  </p>
                  <div className="flex flex-wrap gap-3">
                    <a
                      href={`/${doc.pdfPath}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white shadow-sm px-4 py-2 rounded-xl text-xs uppercase tracking-wide font-bold transition-colors"
                    >
                      <ExternalLink className="size-4" />
                      <span>Open PDF Viewer</span>
                    </a>
                    <a
                      href={`/${doc.pdfPath}`}
                      download
                      className="inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 rounded-xl text-xs uppercase tracking-wide font-bold transition-colors"
                    >
                      <Download className="size-4" />
                      <span>Download PDF</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="text-center py-20 text-slate-500 dark:text-slate-400">
                  <FileText className="size-12 mx-auto text-(--frappe-primary) opacity-30 mb-3" />
                  <p>
                    Document PDF is not yet compiled or compiled copy is
                    missing.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Digital Signature Acceptance Block */}
        <div className="space-y-4">
          <div className={`${cardClass} p-4 space-y-4`}>
            <h3 className="text-sm font-black uppercase tracking-wider flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <Signature className="size-5 text-(--frappe-primary)" />
              Digital Acceptance
            </h3>

            {accepted ? (
              <div className="border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/20 rounded-xl p-4 text-center space-y-2">
                <CheckCircle className="size-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Document Accepted
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  You successfully reviewed and digitally signed this agreement
                  on{" "}
                  {doc.acceptedAt
                    ? new Date(doc.acceptedAt).toLocaleString("en-IN")
                    : "N/A"}
                  .
                </p>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-800 rounded p-2 text-left space-y-1 font-mono">
                  <p>IP: {doc.acceptanceIp || "N/A"}</p>
                  <p className="truncate">
                    UA: {doc.acceptanceUserAgent || "N/A"}
                  </p>
                </div>
              </div>
            ) : isIssued ? (
              <form onSubmit={handleAccept} className="space-y-4">
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Please read the terms outlined in the document preview. By
                  checking the box and typing your name below, you confirm your
                  acceptance of all clauses and joining protocols.
                </p>

                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="terms_check"
                    checked={checkTerms}
                    onChange={(e) => setCheckTerms(e.target.checked)}
                    className="mt-0.5 size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                  />
                  <label
                    htmlFor="terms_check"
                    className="text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer select-none leading-normal"
                  >
                    I read, fully understand, and unconditionally accept the
                    employment/internship terms and conditions specified.
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                    Type full name to sign
                  </label>
                  <input
                    type="text"
                    required
                    value={nameSignature}
                    onChange={(e) => setNameSignature(e.target.value)}
                    placeholder="E.g., Amanulla R"
                    className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
                  />
                </div>

                <button
                  type="submit"
                  disabled={signing}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  {signing ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Signature className="size-4" />
                  )}
                  <span>Sign & Accept Document</span>
                </button>
              </form>
            ) : (
              <div className="border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl p-4 text-center space-y-2 text-amber-700 dark:text-amber-400">
                <AlertTriangle className="size-8 mx-auto" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Document In Draft / Review
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  This document has not been issued to you yet. It is currently
                  under HR, Legal, or Management workflow review.
                </p>
              </div>
            )}
          </div>

          {/* Audit Logs */}
          <div className={`${cardClass} p-4 space-y-3`}>
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-100">
              Audit Trail Log
            </h4>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {auditTrail.map((log: any, idx: number) => (
                <div
                  key={idx}
                  className="border-l-2 border-(--frappe-primary-soft-border) pl-3 space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between text-[9px] text-slate-500 dark:text-slate-400 font-bold uppercase">
                    <span>{log.userName}</span>
                    <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                  </div>
                  <p className="font-semibold text-[11px] uppercase text-slate-800 dark:text-slate-100">
                    {log.action.replace(/_/g, " ")}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {log.details}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
