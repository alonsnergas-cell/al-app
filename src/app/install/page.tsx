import { Footer } from '../footer';
import { InstallGuide } from './install-guide';

export const metadata = { title: 'Install the app · A&L' };

export default function Install() {
  return (
    <>
      <div className="wrap nav">
        <a className="logo" href="/app">A&amp;L</a>
        <a className="btn small" href="/app">Open dashboard</a>
      </div>
      <InstallGuide />
      <Footer />
    </>
  );
}
