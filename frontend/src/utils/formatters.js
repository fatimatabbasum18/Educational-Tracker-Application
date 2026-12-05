import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ASSET_BASE = import.meta.env.VITE_ASSET_URL || 'http://localhost:5000';

export const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${ASSET_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
};

export const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

export const formatDate = (dateValue) => {
  if (!dateValue) return '—';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const toDateInputValue = (dateValue) => {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

export const timeAgo = (dateValue) => {
  if (!dateValue) return '';
  const seconds = Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

/**
 * Export tabular records into a downloadable CSV file.
 */
export const exportToCSV = (filename, headers, rows) => {
  const escapeCell = (value) => {
    const str = String(value ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Export a report table as a styled PDF document using jsPDF + autoTable.
 */
export const exportTableToPDF = ({ title, subtitle, headers, rows, filename }) => {
  const doc = new jsPDF({ orientation: headers.length > 6 ? 'landscape' : 'portrait' });

  doc.setFillColor(124, 58, 237);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('EduTrack — Smart Student Management System', 14, 13);
  doc.setFontSize(10);
  doc.text(`${title}${subtitle ? ` • ${subtitle}` : ''}`, 14, 21);

  autoTable(doc, {
    startY: 35,
    head: [headers],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [109, 40, 217], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 3 },
    alternateRowStyles: { fillColor: [248, 247, 255] },
  });

  doc.save(`${filename}.pdf`);
};

/**
 * Generate a formatted Fee Payment Receipt PDF for an individual fee record.
 */
export const generateFeeReceiptPDF = (fee) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(17, 18, 34);
  doc.rect(0, 0, pageWidth, 38, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text('EduTrack Academy', 16, 17);
  doc.setFontSize(10);
  doc.setTextColor(196, 181, 253);
  doc.text('OFFICIAL FEE PAYMENT RECEIPT', 16, 26);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text(`Receipt #: ${fee.receiptNumber || 'N/A'}`, pageWidth - 16, 18, { align: 'right' });
  doc.setFontSize(9);
  doc.text(`Issued: ${formatDate(fee.paymentDate || fee.createdAt)}`, pageWidth - 16, 26, {
    align: 'right',
  });

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.text('Student Information', 16, 52);
  doc.setFontSize(10);
  doc.text(`Name: ${fee.student?.fullName || 'N/A'}`, 16, 60);
  doc.text(`Student ID: ${fee.student?.studentId || 'N/A'}`, 16, 67);
  doc.text(
    `Class: ${fee.classId ? `${fee.classId.className} - ${fee.classId.section}` : 'N/A'}`,
    16,
    74
  );
  doc.text(`Payment Method: ${fee.paymentMethod || 'N/A'}`, 120, 60);
  doc.text(`Status: ${fee.paymentStatus || 'N/A'}`, 120, 67);

  autoTable(doc, {
    startY: 85,
    head: [['Description', 'Total Fee', 'Paid Amount', 'Remaining Balance']],
    body: [
      [
        fee.feeTitle || 'Tuition Fee',
        formatCurrency(fee.totalFee),
        formatCurrency(fee.paidAmount),
        formatCurrency(fee.remainingAmount),
      ],
    ],
    headStyles: { fillColor: [124, 58, 237] },
    styles: { fontSize: 10, cellPadding: 4 },
  });

  if (fee.paymentHistory && fee.paymentHistory.length > 0) {
    const startY = doc.lastAutoTable.finalY + 12;
    doc.setFontSize(11);
    doc.text('Payment History', 16, startY);
    autoTable(doc, {
      startY: startY + 4,
      head: [['Date', 'Method', 'Amount', 'Note']],
      body: fee.paymentHistory.map((p) => [
        formatDate(p.paymentDate),
        p.paymentMethod,
        formatCurrency(p.amount),
        p.note || '—',
      ]),
      headStyles: { fillColor: [71, 85, 105] },
      styles: { fontSize: 9 },
    });
  }

  const footerY = doc.internal.pageSize.getHeight() - 20;
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text('Generated electronically by EduTrack Smart Student Management System.', pageWidth / 2, footerY, {
    align: 'center',
  });

  doc.save(`${fee.receiptNumber || 'EduTrack-Receipt'}.pdf`);
};
