import { CppSpike } from '../../spikes/CppSpike';
import { FsrsSpike } from '../../spikes/FsrsSpike';
import { LocalDataPanel } from '../../spikes/LocalDataPanel';
import { SupabaseStatus } from '../../spikes/SupabaseStatus';
import '../../spikes/spikes.css';

// Phase 0 dev page: checks that the riskiest building blocks still work.
export default function DevSpikes() {
  return (
    <div className="spikes">
      <h1>
        Keo <span className="muted">· Phase 0 checks</span>
      </h1>
      <CppSpike />
      <FsrsSpike />
      <SupabaseStatus />
      <LocalDataPanel />
    </div>
  );
}
