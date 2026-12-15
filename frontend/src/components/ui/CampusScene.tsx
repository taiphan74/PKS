import { CodeXml, GraduationCap, FileCheck2, Sparkle } from 'lucide-react';
import './campus-scene.css';

export function CampusScene() {
  return (
    <div aria-hidden="true" className="campus-scene">
      <div className="campus-laptop">
        <div className="campus-screen">
          <CodeXml className="size-1/2 text-white" strokeWidth={2.5} />
        </div>
        <div className="campus-keyboard" />
      </div>
      <div className="campus-tile left-[6%] top-[18%] -rotate-12 bg-peach">
        <GraduationCap />
      </div>
      <div className="campus-tile right-[5%] bottom-[17%] rotate-12 bg-mint">
        <FileCheck2 />
      </div>
      <Sparkle className="absolute right-[15%] top-[5%] size-[13%] fill-brand-500 text-brand-500" />
    </div>
  );
}
