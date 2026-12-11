import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { DocumentViewer, type ViewerDocumentSummary } from './DocumentViewer';

interface QuickPreviewModalProps {
  open: boolean;
  onClose: () => void;
  documento: ViewerDocumentSummary | null;
  expedienteId?: string;
  codigoExpediente?: string;
}

export function QuickPreviewModal({
  open,
  onClose,
  documento,
  expedienteId,
  codigoExpediente,
}: QuickPreviewModalProps) {
  return (
    <Modal
      open={open && documento !== null}
      onClose={onClose}
      title={documento?.titulo ?? 'Vista Previa Documental'}
      subtitle={codigoExpediente}
      headerVariant="white"
      maxWidthClass="max-w-5xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cerrar
          </button>
          {expedienteId && (
            <Link
              to={`/expedientes/${expedienteId}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              <ExternalLink className="h-4 w-4" />
              Abrir Expediente
            </Link>
          )}
        </>
      }
    >
      <DocumentViewer documento={documento} expedienteId={expedienteId} />
    </Modal>
  );
}
