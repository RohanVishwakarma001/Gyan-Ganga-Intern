import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck, ShieldX, Download } from 'lucide-react';
import Page from '../components/Page.jsx';
import { Card, Button, PageLoader } from '../components/ui.jsx';
import { api } from '../lib/api.js';

export default function VerifyCertificate() {
  const { id } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['verify', id],
    queryFn: async () => (await api.get(`/verify/${id}`)).data,
    retry: false,
  });

  if (isLoading) return <PageLoader />;

  return (
    <Page className="container-app py-20 flex justify-center">
      <Card className="p-10 max-w-md w-full text-center">
        {isError || !data?.valid ? (
          <>
            <ShieldX className="w-16 h-16 text-red-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold mt-4">Certificate not found</h1>
            <p className="text-muted mt-2">We couldn't verify a certificate with this ID.</p>
          </>
        ) : (
          <>
            <ShieldCheck className="w-16 h-16 text-emerald-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold mt-4">Verified ✓</h1>
            <p className="text-muted mt-2">This is an authentic GYAN GANGA certificate.</p>
            <div className="mt-6 text-left text-sm space-y-2 border rounded-xl p-4" style={{ borderColor: 'var(--border)' }}>
              <Row k="Holder" v={data.certificate.holder} />
              {data.certificate.meta?.projectTitle && <Row k="Project" v={data.certificate.meta.projectTitle} />}
              {data.certificate.meta?.durationMonths && <Row k="Track" v={`${data.certificate.meta.durationMonths} months`} />}
              <Row k="Issued" v={new Date(data.certificate.issuedAt).toLocaleDateString()} />
              <Row k="ID" v={<code className="text-xs">{data.certificate.id}</code>} />
            </div>
            {data.certificate.fileUrl && data.certificate.fileUrl !== 'pending' && (
              <Button as="a" href={data.certificate.fileUrl} target="_blank" rel="noreferrer" className="mt-5"><Download size={16} /> View certificate</Button>
            )}
          </>
        )}
      </Card>
    </Page>
  );
}

const Row = ({ k, v }) => (
  <div className="flex justify-between gap-4"><span className="text-muted">{k}</span><span className="font-medium text-right">{v}</span></div>
);
