import { Link } from 'react-router-dom';
import Page from '../components/Page.jsx';
import { Button } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <Page className="container-app py-32 text-center">
      <h1 className="font-display text-7xl font-extrabold gradient-text">404</h1>
      <p className="text-muted mt-4 text-lg">This page drifted off course.</p>
      <Button as={Link} to="/" className="mt-8">Back to home</Button>
    </Page>
  );
}
