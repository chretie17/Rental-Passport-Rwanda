'use client';
import { Download } from 'lucide-react';
import { Button } from './ui';

// Opens the browser's print dialog; "Save as PDF" produces a clean document (see print styles in globals.css).
export default function PrintButton({ label = 'Download PDF' }) {
  return <Button variant="secondary" icon={Download} onClick={() => window.print()}>{label}</Button>;
}
