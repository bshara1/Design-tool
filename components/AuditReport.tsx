
import React from 'react';
import { AuditIssue } from '../types';

interface AuditReportProps {
  issues: AuditIssue[];
  figmaImage: string;
  actualImage: string;
  diffImage: string;
}

declare const ExcelJS: any;
declare const saveAs: any;

export const AuditReport: React.FC<AuditReportProps> = ({ issues, figmaImage, actualImage, diffImage }) => {
  const exportToExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Design Audit');

    worksheet.columns = [
      { header: 'Priority', key: 'severity', width: 12 },
      { header: 'Category', key: 'category', width: 15 },
      { header: 'Issue Title', key: 'title', width: 35 },
      { header: 'Description', key: 'description', width: 50 },
      { header: 'Expected (Figma)', key: 'expected', width: 30 },
      { header: 'Actual (Build)', key: 'actual', width: 30 },
      { header: 'Visual Evidence', key: 'evidence', width: 40 },
    ];

    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' },
    };

    for (let i = 0; i < issues.length; i++) {
      const issue = issues[i];
      const row = worksheet.addRow({
        severity: issue.severity.toUpperCase(),
        category: issue.category.toUpperCase(),
        title: issue.title,
        description: issue.description,
        expected: issue.expected,
        actual: issue.actual,
      });

      row.height = 120;
      row.alignment = { vertical: 'middle', wrapText: true };
    }

    try {
      const imageId = workbook.addImage({
        base64: diffImage,
        extension: 'png',
      });

      for (let i = 0; i < issues.length; i++) {
        worksheet.addImage(imageId, {
          tl: { col: 6.1, row: i + 1.1 },
          ext: { width: 280, height: 150 }
        });
      }
    } catch (e) {
      console.warn("Could not embed image", e);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buffer]), 'Design_Audit_Report.xlsx');
  };

  const getSeverityStyles = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-900/40 text-red-400 border-red-500/30';
      case 'high': return 'bg-orange-900/40 text-orange-400 border-orange-500/30';
      case 'medium': return 'bg-yellow-900/40 text-yellow-400 border-yellow-500/30';
      default: return 'bg-indigo-900/40 text-indigo-400 border-indigo-500/30';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between sticky top-20 z-40 bg-dark-950/80 backdrop-blur-md py-4 border-b border-gray-800">
        <div>
          <h2 className="text-2xl font-black text-gray-100 tracking-tight">Audit Findings</h2>
          <p className="text-gray-500 text-sm font-medium uppercase tracking-widest">Validated Specs & Build Data</p>
        </div>
        <button
          onClick={exportToExcel}
          className="flex items-center gap-3 px-8 py-4 bg-green-600 text-white rounded-2xl font-black shadow-xl shadow-green-900/20 hover:bg-green-500 transition-all transform hover:-translate-y-1 active:translate-y-0"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          Export Report
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {issues.length > 0 ? issues.map((issue) => (
          <div key={issue.id} className="bg-dark-900 border border-gray-800 rounded-[2.5rem] p-8 shadow-2xl hover:border-gray-700 transition-all group">
            <div className="flex flex-col lg:flex-row justify-between gap-8">
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase border shadow-sm ${getSeverityStyles(issue.severity)}`}>
                    {issue.severity}
                  </span>
                  <span className="text-[10px] font-black text-gray-600 uppercase tracking-[0.25em]">
                    {issue.category}
                  </span>
                </div>
                <h3 className="text-2xl font-black text-gray-100 leading-tight group-hover:text-indigo-400 transition-colors">{issue.title}</h3>
                <p className="text-gray-400 text-base font-medium leading-relaxed">{issue.description}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
                  <div className="bg-dark-800/50 p-6 rounded-2xl border border-gray-800">
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-2">Design Target</p>
                    <p className="text-sm font-semibold text-gray-200 italic">"{issue.expected}"</p>
                  </div>
                  <div className="bg-indigo-900/10 p-6 rounded-2xl border border-indigo-500/20">
                    <p className="text-[10px] font-black text-indigo-500/60 uppercase tracking-widest mb-2">Build Discrepancy</p>
                    <p className="text-sm font-semibold text-indigo-200 italic">"{issue.actual}"</p>
                  </div>
                </div>
              </div>
              <div className="lg:w-72 flex-shrink-0">
                <div className="w-full aspect-square bg-dark-950 rounded-[2rem] overflow-hidden flex items-center justify-center border-4 border-dark-800 shadow-2xl relative group-hover:border-indigo-500/20 transition-all">
                  <img src={diffImage} className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" alt="Diff Evidence" />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-950 to-transparent opacity-60"></div>
                </div>
              </div>
            </div>
          </div>
        )) : (
          <div className="bg-dark-900 border-4 border-dashed border-gray-800 rounded-[3rem] p-24 text-center space-y-6">
             <div className="w-24 h-24 bg-green-900/20 rounded-full flex items-center justify-center mx-auto text-green-500 border border-green-500/20">
               <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
               </svg>
             </div>
             <div className="space-y-2">
               <h3 className="text-3xl font-black text-gray-100 tracking-tight">Pixel Perfect Build</h3>
               <p className="text-gray-500 font-medium max-w-sm mx-auto uppercase text-xs tracking-widest">No significant design discrepancies found.</p>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
