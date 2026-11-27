window.GatesPractice = (() => {
  const { useState } = React;
  const r = Math.SQRT1_2;
  const gates = {
    H: { name: 'Hadamard', matrix: [[r, r], [r, -r]] },
    X: { name: 'Pauli X', matrix: [[0, 1], [1, 0]] },
    Z: { name: 'Pauli Z', matrix: [[1, 0], [0, -1]] },
    S: { name: 'Phase S', matrix: [[1, 0], [0, [0, 1]]] },
    T: { name: 'Phase T', matrix: [[1, 0], [0, [r, r]]] },
    CX: { name: 'Controlled X', base: 'X' },
    CZ: { name: 'Controlled Z', base: 'Z' }
  };

  const algorithms = {
    'Deutsch–Jozsa': {
      initial: '001',
      gates: [['H', 0], ['H', 1], ['H', 2], ['CX', 2, 0], ['CX', 2, 1], ['H', 0], ['H', 1]],
      description: 'Determine whether the two-input oracle f(x₀, x₁) = x₀ ⊕ x₁ is constant or balanced.',
      outcome: 'Measuring q₀ and q₁ gives 11, identifying a balanced function.'
    },
    Grover: {
      initial: '00',
      gates: [['H', 0], ['H', 1], ['CZ', 1, 0], ['H', 0], ['H', 1], ['X', 0], ['X', 1], ['CZ', 1, 0], ['X', 0], ['X', 1], ['H', 0], ['H', 1]],
      description: 'Search four basis states using a phase oracle and one Grover iteration.',
      outcome: 'The oracle marks |11⟩. After amplification, measuring both qubits gives 11 with probability 1.'
    },
    Simon: {
      initial: '000',
      gates: [['H', 0], ['H', 1], ['CX', 2, 0], ['CX', 2, 1], ['H', 0], ['H', 1]],
      description: 'Find the hidden mask for the oracle f(x₀, x₁) = x₀ ⊕ x₁, with its output on q₂.',
      outcome: 'Measuring q₀ and q₁ gives 00 or 11. The nonzero result constrains the hidden mask to 11.'
    },
    Shor: {
      initial: '00',
      gates: [['H', 0], ['CX', 1, 0], ['H', 0]],
      description: 'Compiled order finding for N = 15 and base 11. The work wire encodes the orbit {1, 11}, where modular multiplication acts as X.',
      outcome: 'The phase wire yields 0 or ½. Phase ½ gives order 2, and the classical GCD step gives factors 3 and 5.'
    }
  };

  const levels = {
    Beginner: { wires: 1, length: 3, pool: ['H', 'X', 'Z'] },
    Intermediate: { wires: 2, length: 5, pool: ['H', 'X', 'Z', 'S', 'CX'] },
    Advanced: { wires: 3, length: 8, pool: ['H', 'X', 'Z', 'S', 'T', 'CX', 'CZ'] }
  };

  function pick(items) {
    return items[Math.floor(Math.random() * items.length)];
  }

  function randomCircuit(level) {
    const { wires, length, pool } = levels[level];
    const indices = Array.from({ length: wires }, (_, index) => index);
    return {
      initial: indices.map(() => pick('01')).join(''),
      gates: Array.from({ length }, (_, index) => {
        const gate = index === 1 && wires > 1 ? 'CX' : pick(pool);
        const target = pick(indices);
        return gates[gate].base ? [gate, target, pick(indices.filter(wire => wire !== target))] : [gate, target];
      })
    };
  }

  function simulate({ initial, gates: sequence }) {
    const size = 2 ** initial.length;
    const initialIndex = parseInt(initial, 2);
    let state = Array.from({ length: size }, (_, index) => [Number(index === initialIndex), 0]);

    return sequence.map(([symbol, target, control]) => {
      const gate = gates[symbol];
      const matrix = gates[gate.base]?.matrix || gate.matrix;
      const targetMask = 1 << (initial.length - target - 1);
      const controlMask = control === undefined ? 0 : 1 << (initial.length - control - 1);
      state = state.map((amplitude, index) => {
        if (controlMask && !(index & controlMask)) return amplitude;
        const row = matrix[Number(Boolean(index & targetMask))];
        const input = index & ~targetMask;
        return row.reduce(([real, imaginary], coefficient, column) => {
          const [a, b] = Array.isArray(coefficient) ? coefficient : [coefficient, 0];
          const [x, y] = state[input | (column ? targetMask : 0)];
          return [real + a * x - b * y, imaginary + a * y + b * x];
        }, [0, 0]);
      });
      return state;
    });
  }

  function formatNumber(value) {
    if (Math.abs(Math.abs(value) - r) < 1e-9) return value < 0 ? '−1/√2' : '1/√2';
    return String(Number(value.toFixed(4))).replace('-', '−');
  }

  function blochVector(state, wires, qubit) {
    const mask = 1 << (wires - qubit - 1);
    let x = 0;
    let y = 0;
    let z = 0;
    state.forEach(([a, b], index) => {
      if (index & mask) return;
      const [c, d] = state[index | mask];
      x += 2 * (a * c + b * d);
      y += 2 * (a * d - b * c);
      z += a * a + b * b - c * c - d * d;
    });
    return [x, y, z];
  }

  function BlochSphere({ qubit, vector }) {
    // Orthographic projection with a tilted view of the X and Y axes.
    function project([x, y, z]) {
      return [60 + 39 * (0.6 * x + 0.8 * y), 60 + 39 * (0.32 * x - 0.24 * y - Math.sqrt(0.84) * z)];
    }

    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const point = vector && project(vector);
    return (
      <figure className="w-32 shrink-0 text-center sm:justify-self-end">
        <svg viewBox="0 0 120 120" role="img" aria-label={vector ? `Bloch sphere for q${qubit}: X ${formatNumber(vector[0])}, Y ${formatNumber(vector[1])}, Z ${formatNumber(vector[2])}` : 'Bloch sphere. Select a gate to show a qubit state.'}
          className="mx-auto h-[112px] w-[112px]">
          <circle cx="60" cy="60" r="39" fill="#161836" stroke="#9296c8" />
          <ellipse cx="60" cy="60" rx="39" ry="15.6" fill="none" stroke="#575c86" strokeDasharray="3 3" />
          {axes.map((axis, index) => {
            const [x, y] = project(axis);
            return (
              <g key={index}>
                <line x1={120 - x} y1={120 - y} x2={x} y2={y} stroke="#9296c8" strokeOpacity=".55" />
                <text x={60 + (x - 60) * 1.28} y={60 + (y - 60) * 1.23} fill="#cfd1f0" fontSize="9" textAnchor="middle" dominantBaseline="middle">{'XYZ'[index]}</text>
              </g>
            );
          })}
          {point && (
            <g>
              <line x1="60" y1="60" x2={point[0]} y2={point[1]} stroke="#cfd1f0" strokeWidth="2" />
              <circle cx={point[0]} cy={point[1]} r="3.5" fill="#cfd1f0" />
            </g>
          )}
        </svg>
        <figcaption className="text-xs text-slate-300" aria-live="polite">
          {vector ? `q${qubit} · (${vector.map(value => Number(value.toFixed(2))).join(', ')})` : 'Bloch sphere'}
        </figcaption>
      </figure>
    );
  }

  function formatAmplitude(value) {
    const [real, imaginary] = Array.isArray(value) ? value : [value, 0];
    if (Math.abs(imaginary) < 1e-9) return formatNumber(real);
    const magnitude = Math.abs(Math.abs(imaginary) - 1) < 1e-9 ? '' : formatNumber(Math.abs(imaginary));
    const sign = imaginary < 0 ? '−' : '+';
    return Math.abs(real) < 1e-9
      ? `${imaginary < 0 ? '−' : ''}${magnitude}i`
      : `${formatNumber(real)} ${sign} ${magnitude}i`;
  }

  const buttonClass = 'rounded-lg border border-[#3b4166] px-3 py-2 text-sm hover:bg-[#9296c8]/20';
  const selectedClass = 'bg-[#9296c8]/20 text-[#cfd1f0]';
  const fieldClass = 'rounded-lg border border-[#3b4166] bg-[#0f1128] px-3 py-2 text-sm';

  function Circuit({ circuit, selected, onSelect }) {
    const wires = circuit.initial.length;
    return (
      <div className="overflow-x-auto rounded-xl border border-[#3b4166] bg-[#0f1128]">
        <div className="relative flex w-max min-w-full items-stretch p-3 sm:p-4">
          {Array.from(circuit.initial, (bit, wire) => (
            <div key={wire} aria-hidden="true" className="pointer-events-none absolute inset-x-4 h-px bg-[#9296c8]/50"
              style={{ top: `calc(50% + ${(wire - (wires - 1) / 2) * 3.5}rem)` }} />
          ))}
          <div className="relative mr-2 grid auto-rows-[3.5rem]">
            {Array.from(circuit.initial, (bit, wire) => (
              <div key={wire} className="flex items-center gap-2">
                <span className="bg-[#0f1128] pr-2 font-mono text-sm text-slate-200">q{wire} |{bit}⟩</span>
              </div>
            ))}
          </div>
          {circuit.gates.map(([symbol, target, control], index) => {
            const first = Math.min(target, control ?? target);
            const last = Math.max(target, control ?? target);
            return (
              <div key={index} className="relative grid w-16 auto-rows-[3.5rem] sm:w-20">
                <button type="button" aria-label={`Gate ${index + 1}, ${gates[symbol].name} on q${target}${control === undefined ? '' : `, controlled by q${control}`}`}
                  aria-pressed={selected === index} onClick={() => onSelect(selected === index ? null : index)}
                  style={{ gridRow: `${first + 1} / ${last + 2}` }}
                  className="relative grid auto-rows-[3.5rem] grid-cols-1 items-center justify-items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a8abdb]">
                  {control !== undefined && <span aria-hidden="true" className="absolute inset-y-7 w-0.5 bg-[#a8abdb]" />}
                  {Array.from({ length: last - first + 1 }, (_, offset) => {
                    const wire = first + offset;
                    return (
                      <span key={wire} aria-hidden="true" className="relative flex h-12 items-center justify-center">
                        {wire === control && <span className="h-3 w-3 rounded-full bg-[#a8abdb]" />}
                        {wire === target && (
                          <span className={`flex h-9 w-9 items-center justify-center rounded-md border font-mono text-lg font-semibold ${selected === index ? 'border-[#cfd1f0] bg-[#a8abdb] text-[#0c0d23]' : 'border-[#9296c8] bg-[#161836] text-[#cfd1f0]'}`}>
                            {symbol === 'CX' ? '⊕' : gates[symbol].base || symbol}
                          </span>
                        )}
                      </span>
                    );
                  })}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return function GatesPractice() {
    const [mode, setMode] = useState('Practice');
    const [level, setLevel] = useState('Beginner');
    const [exercise, setExercise] = useState(() => randomCircuit('Beginner'));
    const [algorithm, setAlgorithm] = useState('Deutsch–Jozsa');
    const [custom, setCustom] = useState({ initial: '00', gates: [] });
    const [gate, setGate] = useState('H');
    const [target, setTarget] = useState(0);
    const [control, setControl] = useState(1);
    const [selected, setSelected] = useState(null);
    const circuit = mode === 'Practice' ? exercise : mode === 'Algorithms' ? algorithms[algorithm] : custom;
    const states = selected === null ? [] : simulate(circuit);
    const step = selected === null ? null : circuit.gates[selected];
    const [symbol, selectedTarget, selectedControl] = step || [];
    const vector = step ? blochVector(states[selected], circuit.initial.length, selectedTarget) : null;
    const matrix = step && gates[symbol].matrix;
    const wireOptions = Array.from(custom.initial, (_, wire) => wire);

    function chooseLevel(nextLevel) {
      setLevel(nextLevel);
      setExercise(randomCircuit(nextLevel));
      setSelected(null);
    }

    function resizeCustom(wires) {
      setCustom(previous => ({
        initial: previous.initial.slice(0, wires).padEnd(wires, '0'),
        gates: previous.gates.filter(([, gateTarget, gateControl]) => gateTarget < wires && (gateControl === undefined || gateControl < wires))
      }));
      setTarget(0);
      setControl(1);
      if (wires === 1 && gates[gate].base) setGate('H');
      setSelected(null);
    }

    function addGate(event) {
      event.preventDefault();
      if (gates[gate].base && (control === target || control >= custom.initial.length)) return;
      const next = gates[gate].base ? [gate, target, control] : [gate, target];
      setCustom(previous => ({ ...previous, gates: [...previous.gates, next] }));
      setSelected(null);
    }

    return (
      <section aria-labelledby="gates-practice-heading" className="min-w-0 rounded-2xl border border-[#3b4166] bg-[#0c0d23] p-5 sm:p-6">
        <div className="grid items-start gap-x-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <h2 id="gates-practice-heading" className="text-2xl font-semibold">Gates Practice</h2>
            <div className="my-4 flex flex-wrap gap-2" aria-label="Circuit mode" role="group">
              {['Practice', 'Algorithms', 'Custom'].map(option => (
                <button key={option} type="button" aria-pressed={mode === option} className={`${buttonClass} ${mode === option ? selectedClass : ''}`}
                  onClick={() => { setMode(option); setSelected(null); }}>
                  {option}
                </button>
              ))}
            </div>

            {mode === 'Practice' && (
              <div className="mb-4 flex flex-wrap items-end gap-3">
                <label className="grid gap-1 text-sm text-slate-300">Difficulty
                  <select value={level} onChange={event => chooseLevel(event.target.value)} className={fieldClass}>
                    {Object.keys(levels).map(option => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <button type="button" className={`${buttonClass} ${selectedClass}`} onClick={() => chooseLevel(level)}>New exercise</button>
              </div>
            )}

            {mode === 'Algorithms' && (
              <div className="mb-4">
                <label className="inline-grid gap-1 text-sm text-slate-300">Algorithm
                  <select value={algorithm} className={fieldClass}
                    onChange={event => { setAlgorithm(event.target.value); setSelected(null); }}>
                    {Object.keys(algorithms).map(option => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <p className="mt-3 max-w-3xl text-sm text-slate-300">{circuit.description}</p>
              </div>
            )}

            {mode === 'Custom' && (
              <div className="mb-4 space-y-3">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm">Qubits
                    <select value={custom.initial.length} onChange={event => resizeCustom(Number(event.target.value))} className={fieldClass}>
                      {[1, 2, 3].map(wires => <option key={wires}>{wires}</option>)}
                    </select>
                  </label>
                  {Array.from(custom.initial, (bit, wire) => (
                    <label key={wire} className="grid gap-1 text-sm">Initial q{wire}
                      <select value={bit} className={fieldClass} onChange={event => {
                        const nextBit = event.target.value;
                        setCustom(previous => ({ ...previous, initial: previous.initial.slice(0, wire) + nextBit + previous.initial.slice(wire + 1) }));
                      }}>
                        <option value="0">|0⟩</option><option value="1">|1⟩</option>
                      </select>
                    </label>
                  ))}
                </div>
                <form onSubmit={addGate} className="flex flex-wrap items-end gap-3">
                  <label className="grid gap-1 text-sm">Gate
                    <select value={gate} onChange={event => setGate(event.target.value)} className={fieldClass}>
                      {Object.keys(gates).filter(option => custom.initial.length > 1 || !gates[option].base).map(option => <option key={option}>{option}</option>)}
                    </select>
                  </label>
                  <label className="grid gap-1 text-sm">Target
                    <select value={target} onChange={event => {
                      const wire = Number(event.target.value);
                      setTarget(wire);
                      if (wire === control) setControl(target);
                    }} className={fieldClass}>
                      {wireOptions.map(wire => <option key={wire} value={wire}>q{wire}</option>)}
                    </select>
                  </label>
                  {gates[gate].base && (
                    <label className="grid gap-1 text-sm">Control
                      <select value={control} onChange={event => setControl(Number(event.target.value))} className={fieldClass}>
                        {wireOptions.filter(wire => wire !== target).map(wire => <option key={wire} value={wire}>q{wire}</option>)}
                      </select>
                    </label>
                  )}
                  <button type="submit" className={`${buttonClass} ${selectedClass}`}>Add gate</button>
                </form>
              </div>
            )}
          </div>
          <div className="mb-3 justify-self-end sm:col-start-2 sm:row-start-1 sm:mb-0">
            <BlochSphere qubit={selectedTarget} vector={vector} />
          </div>
        </div>

        <p className="mb-2 text-sm text-slate-400">{circuit.gates.length ? 'Read left to right. Select a gate to reveal the state after that step.' : 'Add a gate to start your circuit.'}</p>
        <Circuit circuit={circuit} selected={selected} onSelect={setSelected} />

        {step && (
          <div className="mt-4 rounded-xl border border-[#3b4166] bg-[#0f1128] p-4" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-[#cfd1f0]">
                {selected === circuit.gates.length - 1 ? 'Final state' : `State after gate ${selected + 1}`}
              </h3>
              {mode === 'Custom' && (
                <button type="button" className={buttonClass} onClick={() => {
                  setCustom(previous => ({ ...previous, gates: previous.gates.filter((_, index) => index !== selected) }));
                  setSelected(null);
                }}>Remove selected gate</button>
              )}
            </div>
            <p className="mt-2 text-sm text-slate-300">
              {gates[symbol].name} on q{selectedTarget}{selectedControl !== undefined && ` when q${selectedControl} is |1⟩`}
            </p>
            {matrix && (
              <div aria-label="Gate matrix, in row order" className="mt-2 inline-grid grid-cols-2 gap-x-3 border-x border-[#9296c8] px-2 text-center font-mono text-sm">
                {matrix.flat().map((entry, index) => <span key={index}>{formatAmplitude(entry)}</span>)}
              </div>
            )}
            <dl className="mt-3 flex flex-wrap gap-2">
              {states[selected].map((amplitude, index) => {
                if (Math.hypot(...amplitude) < 1e-9) return null;
                return (
                  <div key={index} className="flex items-center gap-2 rounded-md bg-[#9296c8]/15 px-2.5 py-1 font-mono text-sm">
                    <dt>|{index.toString(2).padStart(circuit.initial.length, '0')}⟩</dt>
                    <dd>{formatAmplitude(amplitude)}</dd>
                  </div>
                );
              })}
            </dl>
            {circuit.outcome && selected === circuit.gates.length - 1 && <p className="mt-3 text-sm text-slate-300">{circuit.outcome}</p>}
          </div>
        )}
      </section>
    );
  };
})();
