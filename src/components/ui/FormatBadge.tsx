interface FormatBadgeProps {
  extension: string;
  size?: 'xs' | 'sm';
}

interface FormatStyle {
  label: string;
  classes: string;
}

function resolveFormatStyle(rawExt: string): FormatStyle {
  const ext = rawExt.replace(/^\./, '').toLowerCase();

  if (ext === 'pdf') {
    return { label: 'PDF', classes: 'bg-rose-50 text-rose-700 border-rose-200' };
  }
  if (ext === 'doc' || ext === 'docx') {
    return { label: 'DOCX', classes: 'bg-blue-50 text-blue-700 border-blue-200' };
  }
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') {
    return { label: 'XLSX', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  }
  if (ext === 'ppt' || ext === 'pptx') {
    return { label: 'PPTX', classes: 'bg-orange-50 text-orange-700 border-orange-200' };
  }
  if (['jpg', 'jpeg', 'png', 'tif', 'tiff', 'webp', 'bmp'].includes(ext)) {
    return {
      label: ext === 'jpeg' ? 'JPG' : ext.toUpperCase(),
      classes: 'bg-violet-50 text-violet-700 border-violet-200',
    };
  }
  return {
    label: ext ? ext.toUpperCase() : 'ARCH',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  };
}

export function FormatBadge({ extension, size = 'sm' }: FormatBadgeProps) {
  const style = resolveFormatStyle(extension);
  const sizeClass =
    size === 'xs' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center rounded border font-semibold tracking-wide uppercase leading-none ${style.classes} ${sizeClass}`}
    >
      {style.label}
    </span>
  );
}
