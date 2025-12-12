/**
 * Status Color Mockup - Evaluate different visual treatments for cell status
 * 
 * Delete this file once you've chosen your preferred color scheme.
 */

const statuses = ['planned', 'planted', 'ready', 'harvested'] as const;

// Option 1: Current implementation - colored borders on green background
const option1 = {
  name: 'Colored Borders (Current)',
  description: 'Green background for all crops, status shown via border color',
  cellBg: 'bg-green-500',
  styles: {
    planned: 'border-slate-400',
    planted: 'border-emerald-400',
    ready: 'border-amber-400',
    harvested: 'border-purple-400',
  },
};

// Option 2: Thicker bottom border accent
const option2 = {
  name: 'Bottom Border Accent',
  description: 'Subtle 4px bottom border for status indication',
  cellBg: 'bg-green-500',
  styles: {
    planned: 'border-b-4 border-b-slate-400',
    planted: 'border-b-4 border-b-emerald-300',
    ready: 'border-b-4 border-b-amber-300',
    harvested: 'border-b-4 border-b-purple-300',
  },
};

// Option 3: Corner dot indicator
const option3 = {
  name: 'Corner Dot',
  description: 'Small colored dot in corner indicates status',
  cellBg: 'bg-green-500',
  styles: {
    planned: 'slate',
    planted: 'emerald',
    ready: 'amber',
    harvested: 'purple',
  },
  useDot: true,
};

// Option 4: Gradient/fade effect
const option4 = {
  name: 'Gradient Fade',
  description: 'Subtle gradient from status color',
  styles: {
    planned: 'bg-gradient-to-br from-slate-400 to-green-500',
    planted: 'bg-gradient-to-br from-emerald-400 to-green-500',
    ready: 'bg-gradient-to-br from-amber-400 to-green-500',
    harvested: 'bg-gradient-to-br from-purple-400 to-green-500',
  },
};

// Option 5: Muted background tints
const option5 = {
  name: 'Tinted Backgrounds',
  description: 'Background color varies by status (softer greens)',
  styles: {
    planned: 'bg-slate-400',
    planted: 'bg-green-500',
    ready: 'bg-amber-500',
    harvested: 'bg-purple-500',
  },
};

// Option 6: Ring + background
const option6 = {
  name: 'Ring Indicator',
  description: 'Inset ring shows status, background stays consistent',
  cellBg: 'bg-green-500',
  styles: {
    planned: 'ring-2 ring-inset ring-slate-300/60',
    planted: 'ring-2 ring-inset ring-emerald-300/60',
    ready: 'ring-2 ring-inset ring-amber-300/60',
    harvested: 'ring-2 ring-inset ring-purple-300/60',
  },
};

// Option 7: Darker/lighter shade variants
const option7 = {
  name: 'Green Shade Variants',
  description: 'All green but different shades for lifecycle stage',
  styles: {
    planned: 'bg-green-300',
    planted: 'bg-green-500',
    ready: 'bg-green-600',
    harvested: 'bg-green-800',
  },
};

// Option 8: Border + subtle background tint
const option8 = {
  name: 'Border + Tint Combo',
  description: 'Colored border with matching subtle background tint',
  styles: {
    planned: 'bg-slate-100 border-2 border-slate-500 text-slate-700',
    planted: 'bg-emerald-100 border-2 border-emerald-600 text-emerald-800',
    ready: 'bg-amber-100 border-2 border-amber-600 text-amber-800',
    harvested: 'bg-purple-100 border-2 border-purple-600 text-purple-800',
  },
};

// Option 9: High contrast borders
const option9 = {
  name: 'High Contrast Borders',
  description: 'Bolder, more saturated border colors',
  cellBg: 'bg-green-500',
  styles: {
    planned: 'border-2 border-gray-600',
    planted: 'border-2 border-lime-300',
    ready: 'border-2 border-yellow-300',
    harvested: 'border-2 border-fuchsia-400',
  },
};

// Option 10: Diagonal stripe pattern (CSS)
const option10 = {
  name: 'Diagonal Stripes',
  description: 'Striped pattern overlay for status',
  cellBg: 'bg-green-500',
  useStripes: true,
  styles: {
    planned: 'rgba(100,116,139,0.3)', // slate
    planted: 'rgba(52,211,153,0.3)',  // emerald
    ready: 'rgba(251,191,36,0.4)',    // amber
    harvested: 'rgba(168,85,247,0.3)', // purple
  },
};

function MockGrid({ 
  option, 
  showEmpty = true 
}: { 
  option: { cellBg?: string; styles: Record<string, string> }; 
  showEmpty?: boolean;
}) {
  return (
    <div className="grid grid-cols-4 gap-1" style={{ width: '200px' }}>
      {statuses.map((status) => (
        <div
          key={status}
          className={`
            flex items-center justify-center rounded-sm
            h-12 text-xs font-bold text-white
            ${option.cellBg ?? ''}
            ${option.styles[status]}
          `}
        >
          {status.slice(0, 3).toUpperCase()}
        </div>
      ))}
      {showEmpty && (
        <>
          <div className="flex items-center justify-center rounded-sm h-12 text-xs bg-amber-50 text-slate-400 border border-amber-200">
            
          </div>
          <div className="flex items-center justify-center rounded-sm h-12 text-xs bg-amber-50 text-slate-400 border border-amber-200">
            
          </div>
        </>
      )}
    </div>
  );
}

function DotGrid({ option }: { option: typeof option3 }) {
  return (
    <div className="grid grid-cols-4 gap-1" style={{ width: '200px' }}>
      {statuses.map((status) => (
        <div
          key={status}
          className={`
            relative flex items-center justify-center rounded-sm
            h-12 text-xs font-bold text-white bg-green-500
          `}
        >
          <div className={`absolute top-1 right-1 w-2 h-2 rounded-full bg-${option.styles[status]}-400`} />
          {status.slice(0, 3).toUpperCase()}
        </div>
      ))}
    </div>
  );
}

function StripedGrid({ option }: { option: typeof option10 }) {
  return (
    <div className="grid grid-cols-4 gap-1" style={{ width: '200px' }}>
      {statuses.map((status) => (
        <div
          key={status}
          className="relative flex items-center justify-center rounded-sm h-12 text-xs font-bold text-white bg-green-500 overflow-hidden"
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `repeating-linear-gradient(
                45deg,
                transparent,
                transparent 3px,
                ${option.styles[status]} 3px,
                ${option.styles[status]} 6px
              )`,
            }}
          />
          <span className="relative z-10">{status.slice(0, 3).toUpperCase()}</span>
        </div>
      ))}
    </div>
  );
}

function FullBedMockup({ 
  option, 
  title 
}: { 
  option: { cellBg?: string; styles: Record<string, string>; useDot?: boolean; useStripes?: boolean }; 
  title: string;
}) {
  // 4x6 bed with mixed statuses
  const bedLayout = [
    ['planted', 'planted', 'ready', 'ready'],
    ['planted', 'planted', 'ready', null],
    ['planned', 'planned', 'harvested', null],
    ['planned', null, 'harvested', 'harvested'],
    [null, null, 'planted', 'planted'],
    [null, null, 'planted', 'planted'],
  ];

  return (
    <div className="border border-slate-300 rounded-lg p-3 bg-white">
      <p className="text-sm font-semibold text-slate-700 mb-2">{title}</p>
      <div 
        className="grid gap-px bg-amber-700 p-1 rounded"
        style={{ gridTemplateColumns: 'repeat(4, 44px)' }}
      >
        {bedLayout.flat().map((status, i) => {
          if (!status) {
            return (
              <div
                key={i}
                className="flex items-center justify-center h-11 rounded-sm bg-amber-50 text-slate-400 text-xs"
              />
            );
          }
          
          if (option.useDot) {
            return (
              <div
                key={i}
                className="relative flex items-center justify-center h-11 rounded-sm bg-green-500 text-white text-xs font-bold"
              >
                <div className={`absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-${option.styles[status]}-400`} />
                {status.slice(0, 3).toUpperCase()}
              </div>
            );
          }
          
          if (option.useStripes) {
            return (
              <div
                key={i}
                className="relative flex items-center justify-center h-11 rounded-sm bg-green-500 text-white text-xs font-bold overflow-hidden"
              >
                <div
                  className="absolute inset-0"
                  style={{
                    backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 2px, ${option.styles[status]} 2px, ${option.styles[status]} 4px)`,
                  }}
                />
                <span className="relative z-10">{status.slice(0, 3).toUpperCase()}</span>
              </div>
            );
          }
          
          return (
            <div
              key={i}
              className={`
                flex items-center justify-center h-11 rounded-sm text-xs font-bold text-white
                ${option.cellBg ?? ''}
                ${option.styles[status]}
              `}
            >
              {status.slice(0, 3).toUpperCase()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatusColorMockup() {
  const allOptions = [
    { ...option1, id: 1 },
    { ...option2, id: 2 },
    { ...option3, id: 3 },
    { ...option4, id: 4 },
    { ...option5, id: 5 },
    { ...option6, id: 6 },
    { ...option7, id: 7 },
    { ...option8, id: 8 },
    { ...option9, id: 9 },
    { ...option10, id: 10 },
  ];

  return (
    <div className="p-6 bg-slate-100 min-h-screen">
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Status Color Options</h1>
      <p className="text-slate-600 mb-6">
        Evaluate different visual treatments for showing cell status (planned → planted → ready → harvested)
      </p>

      {/* Legend */}
      <div className="mb-8 p-4 bg-white rounded-lg border border-slate-200">
        <p className="text-sm font-semibold text-slate-700 mb-2">Status Legend</p>
        <div className="flex gap-6 text-sm text-slate-600">
          <span><strong>PLA</strong> = Planned (not yet planted)</span>
          <span><strong>PLN</strong> = Planted (in ground)</span>
          <span><strong>REA</strong> = Ready to harvest</span>
          <span><strong>HAR</strong> = Harvested</span>
        </div>
      </div>

      {/* Grid of all options - small preview */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-12">
        {allOptions.map((opt) => (
          <div key={opt.id} className="bg-white rounded-lg p-4 border border-slate-200">
            <p className="text-sm font-semibold text-slate-800 mb-1">
              {opt.id}. {opt.name}
            </p>
            <p className="text-xs text-slate-500 mb-3">{opt.description}</p>
            {'useDot' in opt && opt.useDot ? (
              <DotGrid option={opt as typeof option3} />
            ) : 'useStripes' in opt && opt.useStripes ? (
              <StripedGrid option={opt as typeof option10} />
            ) : (
              <MockGrid option={opt} showEmpty={false} />
            )}
          </div>
        ))}
      </div>

      {/* Full bed mockups for top choices */}
      <h2 className="text-xl font-bold text-slate-800 mb-4">Full Bed Previews</h2>
      <p className="text-slate-600 mb-4">See how each option looks in a realistic 4×6 bed with mixed statuses</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <FullBedMockup option={option1} title="1. Colored Borders (Current)" />
        <FullBedMockup option={option2} title="2. Bottom Border Accent" />
        <FullBedMockup option={option3} title="3. Corner Dot" />
        <FullBedMockup option={option5} title="5. Tinted Backgrounds" />
        <FullBedMockup option={option6} title="6. Ring Indicator" />
        <FullBedMockup option={option8} title="8. Border + Tint Combo" />
        <FullBedMockup option={option9} title="9. High Contrast Borders" />
        <FullBedMockup option={option10} title="10. Diagonal Stripes" />
      </div>

      {/* Custom color picker section */}
      <div className="mt-12 p-6 bg-white rounded-lg border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800 mb-2">Color Suggestions</h2>
        <p className="text-sm text-slate-600 mb-4">
          If you want to try different colors, here are some semantic options:
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="font-semibold text-slate-700">Planned</p>
            <div className="flex gap-2 mt-1">
              <span className="w-6 h-6 rounded bg-slate-400" title="slate" />
              <span className="w-6 h-6 rounded bg-gray-400" title="gray" />
              <span className="w-6 h-6 rounded bg-blue-300" title="blue" />
            </div>
          </div>
          <div>
            <p className="font-semibold text-slate-700">Planted</p>
            <div className="flex gap-2 mt-1">
              <span className="w-6 h-6 rounded bg-emerald-400" title="emerald" />
              <span className="w-6 h-6 rounded bg-green-400" title="green" />
              <span className="w-6 h-6 rounded bg-lime-400" title="lime" />
            </div>
          </div>
          <div>
            <p className="font-semibold text-slate-700">Ready</p>
            <div className="flex gap-2 mt-1">
              <span className="w-6 h-6 rounded bg-amber-400" title="amber" />
              <span className="w-6 h-6 rounded bg-yellow-400" title="yellow" />
              <span className="w-6 h-6 rounded bg-orange-400" title="orange" />
            </div>
          </div>
          <div>
            <p className="font-semibold text-slate-700">Harvested</p>
            <div className="flex gap-2 mt-1">
              <span className="w-6 h-6 rounded bg-purple-400" title="purple" />
              <span className="w-6 h-6 rounded bg-violet-400" title="violet" />
              <span className="w-6 h-6 rounded bg-rose-400" title="rose" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StatusColorMockup;
