"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Download, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadFile, toCsv } from "@/lib/exports";
interface Record {
  date: string;
  member: string;
  detail: string;
}
export function ContributionExport({
  groupName,
  records,
}: {
  groupName: string;
  records: Record[];
}) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const finish = () => setPrinting(false);
    window.addEventListener("afterprint", finish, { once: true });
    window.print();
    return () => window.removeEventListener("afterprint", finish);
  }, [printing]);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setPrinting(true)}>
        <FileDown size={15} />
        Print / save PDF
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          downloadFile(
            "evenly-contributions.csv",
            toCsv([
              ["Group", "Date", "Member", "Contribution"],
              ...records.map((r) => [groupName, r.date, r.member, r.detail]),
            ]),
            "text/csv;charset=utf-8",
          )
        }
      >
        <Download size={15} />
        Export CSV
      </Button>
      {printing &&
        createPortal(
          <article
            id="contribution-print-report"
            className="contribution-print-report"
          >
            <h1>{groupName}</h1>
            <p>
              Evenly · Contribution record ·{" "}
              {new Date().toLocaleDateString("en-US")}
            </p>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Member</th>
                  <th>Contribution</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r, i) => (
                  <tr key={i}>
                    <td>{r.date}</td>
                    <td>{r.member}</td>
                    <td>{r.detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!records.length && <p>No completed contributions yet.</p>}
          </article>,
          document.body,
        )}
    </>
  );
}
