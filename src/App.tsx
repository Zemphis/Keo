import { CppSpike } from './spikes/CppSpike';
import { FsrsSpike } from './spikes/FsrsSpike';
import { SupabaseStatus } from './spikes/SupabaseStatus';

// Phase 0 dev page: checks the riskiest building blocks work before the real UI exists.
export default function App() {
  return (
    <>
      <h1>
        Keo <span className="muted">· Phase 0 checks</span>
      </h1>
      <CppSpike />
      <FsrsSpike />
      <SupabaseStatus />
    </>
  );
}
